import { type FastifyInstance } from "fastify";
import path from "node:path";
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
