import { type FastifyInstance, type FastifyRequest } from "fastify";
import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { Agent } from "../core/agent.js";
import { StockModule } from "../modules/stock/module.js";
import { ComptabiliteModule } from "../modules/comptabilite.js";
import { MarketingModule } from "../modules/marketing.js";
import { PricingModule } from "../modules/pricing.js";
import { AnalyseModule } from "../modules/analyse.js";
import { SupportModule } from "../modules/support.js";
import { ConformiteModule } from "../modules/conformite.js";
import { OutilsModule } from "../modules/outils.js";
import { AutomatisationModule } from "../modules/automatisation.js";
import { NotificationsModule } from "../modules/notifications.js";
import { AbonnementModule } from "../modules/abonnement.js";
import { OrderModule } from "../modules/orders.js";

interface ApiOptions {
  port?: number;
  dbPath?: string;
}

export async function startApiServer(options: ApiOptions = {}): Promise<FastifyInstance> {
  const agent = new Agent({ dbPath: options.dbPath ?? "merchant.db" });
  agent.use(new StockModule());
  agent.use(new OrderModule());
  agent.use(new ComptabiliteModule());
  agent.use(new MarketingModule());
  agent.use(new PricingModule());
  agent.use(new AnalyseModule());
  agent.use(new SupportModule());
  agent.use(new ConformiteModule());
  agent.use(new OutilsModule());
  agent.use(new AutomatisationModule());
  agent.use(new NotificationsModule());
  agent.use(new AbonnementModule());
  await agent.bootstrap();

  const app = (await import("fastify")).default({ logger: { level: "info" } });

  const __dirname = path.dirname(fileURLToPath(import.meta.url));
  const sitePath = path.join(__dirname, "..", "..", "site");

  app.register((await import("@fastify/static")).default, {
    root: sitePath,
    prefix: "/",
  });

  // CORS support pour le site web
  app.addHook("onRequest", async (req, reply) => {
    reply.header("Access-Control-Allow-Origin", "*");
    reply.header("Access-Control-Allow-Methods", "GET,POST,PUT,DELETE,OPTIONS");
    reply.header("Access-Control-Allow-Headers", "Content-Type,Authorization");
    if (req.method === "OPTIONS") {
      reply.send();
    }
  });

  app.get("/health", async () => ({ status: "ok", timestamp: new Date().toISOString() }));

  app.get("/api/products", async () => {
    const stock = agent.getModuleSync<StockModule>("stock");
    if (!stock) throw new Error("Stock module not loaded");
    return stock.listProducts();
  });

  app.post("/api/products", async (request) => {
    const stock = agent.getModuleSync<StockModule>("stock");
    if (!stock) throw new Error("Stock module not loaded");
    const body = request.body as {
      name: string;
      price: number;
      cost: number;
      stock?: number;
      category?: string;
      minStock?: number;
    };
    return stock.addProduct({
      name: body.name,
      category: body.category ?? "general",
      purchasePrice: body.cost,
      salePrice: body.price,
      stock: body.stock ?? 0,
      minStock: body.minStock ?? 5,
      unit: "pièce",
      tags: [],
      isService: false,
    });
  });

  app.get("/api/products/low-stock", async () => {
    const stock = agent.getModuleSync<StockModule>("stock");
    if (!stock) throw new Error("Stock module not loaded");
    return stock.lowStockProducts();
  });

  app.get("/api/stock/value", async () => {
    const stock = agent.getModuleSync<StockModule>("stock");
    if (!stock) throw new Error("Stock module not loaded");
    return { value: await stock.getStockValue() };
  });

  app.post("/api/orders", async (request) => {
    const orders = agent.getModuleSync<OrderModule>("orders");
    if (!orders) throw new Error("Orders module not loaded");
    const body = request.body as {
      items: Array<{ productId: string; quantity: number }>;
      customerName?: string;
      paymentMethod?: string;
      taxRate?: number;
      shipping?: number;
      discount?: number;
    };
    return orders.createOrder({
      items: body.items,
      customerName: body.customerName,
      paymentMethod: (body.paymentMethod as "cash") ?? "cash",
      taxRate: body.taxRate,
      shipping: body.shipping,
      discount: body.discount,
    });
  });

  app.get("/api/orders/:id", async (request) => {
    const orders = agent.getModuleSync<OrderModule>("orders");
    if (!orders) throw new Error("Orders module not loaded");
    const { id } = request.params as { id: string };
    const order = await orders.getOrder(id);
    if (!order) throw new Error("Order not found");
    return order;
  });

  app.get("/api/reports/daily", async () => {
    const analyse = agent.getModuleSync<AnalyseModule>("analyse");
    const compta = agent.getModuleSync<ComptabiliteModule>("comptabilite");
    if (!analyse || !compta) throw new Error("Modules not loaded");
    const today = new Date();
    const summary = await agent.getModuleSync<OrderModule>("orders")?.getDailySummary(today);
    const caisse = await compta.getDailyPrendreCharge(today);
    return { ...summary, caisse };
  });

  // Endpoint activité globale : commandes, paiements, abonnements, WhatsApp
  // Query optionnelle ?date=YYYY-MM-DD pour suivre l'activité d'un jour précis
  app.get("/api/activity", async (request: FastifyRequest<{ Querystring: { date?: string; tenantId?: string } }>) => {
    const orders = agent.getModuleSync<OrderModule>("orders");
    const compta = agent.getModuleSync<ComptabiliteModule>("comptabilite");
    const now = new Date();

    // Filtrage par date optionnelle (suivi quotidien d'activité)
    let startDay: Date | null = null;
    let endDay: Date | null = null;
    if (request.query.date) {
      const parsed = new Date(request.query.date as string);
      if (!isNaN(parsed.getTime())) {
        startDay = new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());
        endDay = new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate() + 1);
      }
    }

    // Période de requête : jour précis si date fournie, sinon 7 derniers jours
    let periodStart: Date, periodEnd: Date;
    if (startDay && endDay) {
      periodStart = startDay;
      periodEnd = endDay;
    } else {
      periodStart = new Date(now);
      periodStart.setDate(periodStart.getDate() - 7);
      periodEnd = now;
    }

    // Toutes les commandes de la période
    let allOrders: any[] = [];
    try {
      allOrders = await orders?.getOrdersByDateRange?.(periodStart, periodEnd) ?? [];
    } catch {
      allOrders = [];
    }

    // Synthèse des paiements
    const paymentSummary = {
      pending: allOrders.filter((o: any) => o.paymentStatus === "pending").length,
      paid: allOrders.filter((o: any) => o.paymentStatus === "paid").length,
      cancelled: allOrders.filter((o: any) => o.status === "cancelled").length,
      totalRevenue: allOrders.reduce((sum: number, o: any) => sum + (o.total ?? 0), 0),
    };

    // Flux de trésorerie de la période (caisse du jour si date fournie)
    let cashFlow = { income: 0, expense: 0, balance: 0 };
    try {
      if (startDay && endDay) {
        const dayFlow = await compta?.getCashFlowBetween?.(startDay, endDay);
        if (dayFlow) cashFlow = dayFlow;
      } else {
        const balance = await compta?.getCashBalance?.();
        cashFlow = { income: 0, expense: 0, balance: balance ?? 0 };
      }
    } catch {
      // keep defaults
    }

    // Données d'abonnement (via module abonnement)
    let subscriptionInfo = null;
    try {
      const sub = agent.getModuleSync<any>("abonnement");
      const tid = (request.query as { tenantId?: string }).tenantId ?? agent.tenantIdValue ?? "default";
      if (sub) {
        subscriptionInfo = await sub.getStatus(tid);
      } else {
        const subscriptionText = `💳 *Abonnement merchant.ci — 1 500 FCFA / mois*\n\nVotre assistant commercial virtuel sur WhatsApp : catalogue, stock, commandes, factures et suivi client.\n\n*Pour vous abonner :*\nMTN : *150*1*1*1500*${process.env.MERCHANT_PHONE ?? "+225 07 00 75 96 87"}#\nOrange : #144*1500*${process.env.MERCHANT_PHONE ?? "+225 07 00 75 96 87"}#\nWave : ouvrez l'app Wave → Payer → ${process.env.MERCHANT_PHONE ?? "+225 07 00 75 96 87"}\nMoov : *155*1500*${process.env.MERCHANT_PHONE ?? "+225 07 00 75 96 87"}#\n\nIndiquez "ABONNEMENT" lors du transfert. Votre bot est activé dès confirmation du paiement.\n\nBesoin d'aide ? Écrivez *bonjour*.`;
        subscriptionInfo = { enabled: true, priceFCFA: 1500, setupInstructions: subscriptionText };
      }
    } catch {
      subscriptionInfo = { enabled: false };
    }

    // Activité WhatsApp (via notifications module si disponible)
    let whatsappActivity = { messagesSent: 0, lastMessage: null };
    try {
      const notif = agent.getModuleSync<any>("notifications");
      if (notif?.ctx?.logger) {
        whatsappActivity = { messagesSent: 0, lastMessage: null };
      }
    } catch {
      // keep defaults
    }

    return {
      date: startDay ? startDay.toISOString().slice(0, 10) : null,
      recentOrders: allOrders.map((o: any) => ({
        id: o.id,
        customerName: o.customerName,
        total: o.total,
        paymentStatus: o.paymentStatus,
        status: o.status,
        createdAt: o.createdAt,
      })).slice(0, 20),
      paymentSummary,
      cashFlow,
      subscription: subscriptionInfo,
      whatsappActivity,
      generatedAt: now.toISOString(),
    };
  });

  // Assistant IA Chat Endpoint pour le site web (avec nom du client, logo et réponses automatiques)
  app.post("/api/chat", async (request) => {
    const body = request.body as { customerName?: string; message?: string; tenantId?: string };
    const name = (body.customerName ?? "Client").trim();
    const text = (body.message ?? "").trim().toLowerCase();
    const tid = body.tenantId ?? agent.tenantIdValue ?? "default";

    const { handleChat } = await import("../chat-handler.js");
    const result = await handleChat(agent, name, body.message ?? "", tid);
    return {
      sender: "merchant.ci Assistant",
      customerName: name,
      reply: result.reply,
      timestamp: new Date().toISOString(),
    };
  });

  app.post("/api/products/import", async (request) => {
    const stock = agent.getModuleSync<StockModule>("stock");
    if (!stock) throw new Error("Stock module not loaded");
    const body = request.body as { csv: string; tenantId?: string };
    const tid = body.tenantId ?? agent.tenantIdValue ?? "default";
    const { parseCsv, validateRow } = await import("../utils/csv.js");
    const rows = parseCsv(body.csv);
    let ok = 0, fail = 0;
    const errors: string[] = [];
    for (const row of rows) {
      const err = validateRow(row);
      if (err) { errors.push(`${row.name}: ${err}`); fail++; continue; }
      try {
        await stock.addProduct({
          name: row.name,
          category: row.category,
          purchasePrice: row.purchasePrice,
          salePrice: row.salePrice,
          stock: row.stock,
          minStock: row.minStock,
          unit: row.unit,
          barcode: row.barcode,
          tags: row.tags ?? [],
          isService: row.isService ?? false,
          description: row.description,
        }, tid);
        ok++;
      } catch (e) {
        errors.push(`${row.name}: ${e instanceof Error ? e.message : e}`);
        fail++;
      }
    }
    return { ok, fail, errors };
  });

  app.get("/api/products/export", async (request) => {
    const stock = agent.getModuleSync<StockModule>("stock");
    if (!stock) throw new Error("Stock module not loaded");
    const tid = (request.query as { tenantId?: string }).tenantId ?? agent.tenantIdValue ?? "default";
    const { toCsv } = await import("../utils/csv.js");
    const products = await stock.listProducts(undefined, tid);
    return { csv: toCsv(products), count: products.length };
  });

  app.post("/api/shop/init", async (request) => {
    const body = request.body as {
      tenantId: string;
      name: string;
      type: string;
      phone?: string;
      owner?: string;
      currency?: string;
    };
    return {
      ok: true,
      tenantId: body.tenantId,
      name: body.name,
      type: body.type,
      phone: body.phone,
      owner: body.owner,
      currency: body.currency ?? "FCFA",
      createdAt: new Date().toISOString(),
    };
  });

  app.get("/api/qr", async (request, reply) => {
    const qrPath = path.resolve("qr-code-merchant-ci.png");
    try {
      if (fs.existsSync(qrPath)) {
        const stream = fs.createReadStream(qrPath);
        reply.type("image/png");
        return reply.send(stream);
      }
      return reply.code(404).send({ error: "QR code not generated yet." });
    } catch (e) {
      return reply.code(500).send({ error: "Could not read QR code" });
    }
  });

  app.get("/api/supervision", async () => {
    const compta = agent.getModuleSync<ComptabiliteModule>("comptabilite");
    const stock = agent.getModuleSync<StockModule>("stock");
    const balance = await compta?.getCashBalance?.() ?? 0;
    const stockVal = await stock?.getStockValue?.() ?? 0;
    const ordersSummary = await agent.getModuleSync<OrderModule>("orders")?.getDailySummary?.(new Date()) ?? {};

    const sessionDir = path.resolve(".wwebjs_auth");
    const sessionExists = fs.existsSync(sessionDir) && fs.readdirSync(sessionDir).length > 0;

    return {
      bot: {
        status: sessionExists ? "active" : (fs.existsSync(path.resolve("qr-code-merchant-ci.png")) ? "waiting_scan" : "stopped"),
        hasQr: fs.existsSync(path.resolve("qr-code-merchant-ci.png")),
        platform: "WhatsApp",
        phone: "+225 07 00 75 96 87"
      },
      finances: {
        cashBalance: balance,
        stockValue: stockVal,
        todaySales: ordersSummary.totalRevenue ?? 0,
        currency: "FCFA"
      },
      generatedAt: new Date().toISOString()
    };
  });

  const port = options.port ?? Number(process.env.PORT ?? 3000);
  await app.listen({ port, host: "0.0.0.0" });
  console.log(`🚀 Serveur API & Web merchant.ci démarré sur le port ${port}`);
  return app;
}

const mainFile = process.argv[1]?.replace(/\\/g, "/");
	const isMain = mainFile?.endsWith("server.ts") || mainFile?.endsWith("server.js");
if (isMain) {
  startApiServer().catch((err) => {
    console.error("Erreur au démarrage de l'API:", err);
    process.exit(1);
  });
}
