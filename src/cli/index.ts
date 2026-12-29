import { Command } from "commander";
import { Agent } from "../core/agent.js";
import { BusinessConfigSchema } from "../core/types.js";
import { StockModule } from "../modules/stock/module.js";
import { OrderModule } from "../modules/orders.js";
import { ComptabiliteModule } from "../modules/comptabilite.js";
import { MarketingModule } from "../modules/marketing.js";
import { PricingModule } from "../modules/pricing.js";
import { AnalyseModule } from "../modules/analyse.js";
import { SupportModule } from "../modules/support.js";
import { ConformiteModule } from "../modules/conformite.js";
import { OutilsModule } from "../modules/outils.js";
import { AutomatisationModule } from "../modules/automatisation.js";
import { AbonnementModule } from "../modules/abonnement.js";
import { parseCsv, toCsv, validateRow, CSV_HEADER } from "../utils/csv.js";

function buildAgent(dbPath: string, tenantId?: string): Agent {
  const agent = new Agent({ dbPath, tenantId });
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
  agent.use(new AbonnementModule());
  return agent;
}

const program = new Command();

program.name("merchant-agent").description("Agent IA universel pour les commerçants").version("1.0.0");

program
  .command("init")
  .description("Initialiser la base de données et la configuration")
  .option("-n, --name <name>", "Nom de la boutique")
  .option("-t, --type <type>", "Type de commerce (boutique_physique, ecommerce, marche, food_truck, salon_coiffure, garage, restaurant, service, autre)")
  .option("--currency <currency>", "Devise (FCFA, EUR, USD)")
  .action(async (opts: { name?: string; type?: string; currency?: string }) => {
    const dbPath = process.env.MERCHANT_DB ?? "merchant.db";
    const agent = buildAgent(dbPath);

    if (!opts.name) {
      console.log("Usage: merchant-agent init --name \"Ma Boutique\" --type boutique_physique");
      console.log("Le commerce peut aussi être configuré dans le fichier .env ou via l'API.");
      await agent.shutdown();
      return;
    }

    const config = BusinessConfigSchema.parse({
      id: "default",
      name: opts.name,
      type: opts.type ?? "boutique_physique",
      currency: opts.currency ?? "FCFA",
    });

    await agent.db.config.set(config);
    await agent.bootstrap();
    console.log(`✅ Commerce configuré : ${config.name} (${config.type})`);
    await agent.shutdown();
  });

program
  .command("product")
  .description("Gérer les produits (add, list, stock, value)")
  .argument("<action>", "add | list | stock | value")
  .option("-n, --name <name>", "Nom du produit")
  .option("-p, --price <price>", "Prix de vente (FCFA)")
  .option("-c, --cost <cost>", "Coût d'achat")
  .option("-s, --stock <stock>", "Stock initial")
  .option("--category <category>", "Catégorie")
  .option("--tenant <tenant>", "Identifiant du tenant (multi-boutique)")
  .action(async (action: string, opts: Record<string, string>) => {
    const agent = buildAgent(process.env.MERCHANT_DB ?? "merchant.db", opts.tenant);
    await agent.bootstrap();
    const stock = agent.getModuleSync<StockModule>("stock");

    if (!stock) { console.error("Module stock non chargé"); await agent.shutdown(); return; }
    if (action === "add") {
      if (!opts.name || !opts.price || !opts.cost) {
        console.error("Usage: merchant-agent product add --name \"Produit\" --price 5000 --cost 3000 [--stock 10] [--category catégorie]");
        await agent.shutdown();
        return;
      }
      const product = await stock.addProduct({
        name: opts.name,
        category: opts.category ?? "general",
        purchasePrice: Number(opts.cost),
        salePrice: Number(opts.price),
        stock: Number(opts.stock ?? 0),
        minStock: 5,
        unit: "pièce",
        tags: [],
        isService: false,
      });
      console.log(`✅ Produit créé : ${product.name} (${product.id})`);
    } else if (action === "list") {
      const products = await stock.listProducts();
      console.table(products.map((p) => ({ id: p.id, nom: p.name, catégorie: p.category, prix: p.salePrice, stock: p.stock })));
    } else if (action === "stock") {
      const low = await stock.lowStockProducts();
      console.log(`Produits sous le seuil : ${low.length}`);
      console.table(low.map((p) => ({ nom: p.name, stock: p.stock, minStock: p.minStock })));
    } else if (action === "value") {
      console.log(`Valeur du stock : ${Math.round(await stock.getStockValue())} FCFA`);
    }

    await agent.shutdown();
  });

program
  .command("order")
  .description("Créer une commande")
  .option("-c, --customer <name>", "Nom du client")
  .option("-i, --item <productId:qty>", "Produit:quantité (répétable)")
  .option("-m, --method <method>", "Méthode de paiement (cash, mobile_money_orange, etc.)")
  .action(async (opts: { customer?: string; item?: string[]; method?: string }) => {
    const agent = buildAgent(process.env.MERCHANT_DB ?? "merchant.db");
    await agent.bootstrap();
    const orders = agent.getModuleSync<OrderModule>("orders");
    const stock = agent.getModuleSync<StockModule>("stock");

    if (!orders || !stock) { console.error("Modules non chargés"); await agent.shutdown(); return; }

    const itemsSpec = Array.isArray(opts.item) ? opts.item : opts.item ? [opts.item] : [];
    const items = itemsSpec.map((spec) => {
      const [productId, qty] = spec.split(":");
      return { productId: productId ?? "", quantity: Number(qty ?? 1) };
    });

    if (items.length === 0) {
      console.error("Usage: merchant-agent order create --item <productId:qty> --item <productId:qty>");
      await agent.shutdown();
      return;
    }

    const products = await Promise.all(items.map((i) => stock.getProduct(i.productId)));
    if (products.some((p) => !p)) {
      console.error("Un ou plusieurs produits introuvables");
      await agent.shutdown();
      return;
    }

    const order = await orders.createOrder({
      items,
      customerName: opts.customer,
      paymentMethod: (opts.method as "cash") ?? "cash",
    });
    console.log(`✅ Commande créée : ${order.id} — Total : ${order.total} FCFA`);
    await agent.shutdown();
  });

program
  .command("report")
  .description("Générer un rapport (daily | weekly | monthly)")
  .argument("<type>", "daily | weekly | monthly")
  .action(async (type: string) => {
    const agent = buildAgent(process.env.MERCHANT_DB ?? "merchant.db");
    await agent.bootstrap();
    const analyse = agent.getModuleSync<AnalyseModule>("analyse");
    const compta = agent.getModuleSync<ComptabiliteModule>("comptabilite");
    const orders = agent.getModuleSync<OrderModule>("orders");

    if (!analyse || !compta || !orders) { console.error("Modules non chargés"); await agent.shutdown(); return; }

    if (type === "daily") {
      const today = new Date();
      const summary = await orders!.getDailySummary(today);
      console.log(`📅 Aujourd'hui (${today.toLocaleDateString("fr-CI")})`);
      console.log(`Commandes : ${summary.orders}`);
      console.log(`CA : ${Math.round(summary.revenue)} FCFA`);
      console.log(`Panier moyen : ${Math.round(summary.averageTicket)} FCFA`);
      const caisse = await compta.getDailyPrendreCharge(today);
      console.log(`Caisse : entrées ${Math.round(caisse.totalCollected)} / sorties ${Math.round(caisse.expenses)} / net ${Math.round(caisse.net)} FCFA`);
    } else if (type === "monthly") {
      const now = new Date();
      const report = await compta.getMonthlyReport(now.getMonth() + 1, now.getFullYear());
      console.log(`📊 Rapport ${now.toLocaleDateString("fr-CI", { month: "long", year: "numeric" })}`);
      console.log(`Chiffre d'affaires : ${Math.round(report.revenue)} FCFA`);
      console.log(`Dépenses : ${Math.round(report.expenses)} FCFA`);
      console.log(`Bénéfice : ${Math.round(report.profit)} FCFA`);
      console.log(`Marge : ${report.marginPercent.toFixed(1)}%`);
      console.log(`Trésorerie : ${Math.round(report.cashOnHand)} FCFA`);
      console.log(`Principales dépenses : ${report.topExpenseCategory ?? "N/A"}`);
    } else if (type === "weekly") {
      const insights = await analyse.getInsights();
      console.log("📈 Insights :");
      insights.forEach((i) => console.log(`• ${i}`));
    }

    await agent.shutdown();
  });

program
  .command("ask")
  .description("Poser une question à l'agent (chat)")
  .argument("<question>")
  .action(async (question: string) => {
    const agent = buildAgent(process.env.MERCHANT_DB ?? "merchant.db");
    await agent.bootstrap();
    console.log(`Question : ${question}`);
    console.log("→ L'agent répond via les modules métiers. Utilisez l'API (/api/chat) pour l'IA complète.");
    await agent.shutdown();
  });

program
  .command("serve")
  .description("Démarrer le serveur API HTTP")
  .option("-p, --port <port>", "Port (défaut: PORT, sinon 3000)", process.env.PORT ?? "3000")
  .action(async (opts: { port: string }) => {
    const { startApiServer } = await import("../api/server.js");
    const dbPath = process.env.MERCHANT_DB ?? "merchant.db";
    // Premier démarrage : créer la configuration pour que le serveur puisse se lancer sans "init" manuel.
    const setup = new Agent({ dbPath });
    if (!(await setup.db.config.get())) {
      await setup.db.config.set(BusinessConfigSchema.parse({
        id: "default",
        name: process.env.SHOP_NAME || "Ma Boutique",
        type: process.env.SHOP_TYPE || "boutique_physique",
      }));
    }
    await setup.db.close();
    await startApiServer({ port: Number(opts.port), dbPath });
  });

program
  .command("csv")
  .description("Import/export CSV des produits (import <file> | export [file])")
  .argument("<action>", "import | export")
  .argument("[file]", "Chemin du fichier CSV")
  .option("--tenant <tenant>", "Identifiant du tenant (multi-boutique)")
  .action(async (action: string, file: string | undefined, opts: { tenant?: string }) => {
    const agent = buildAgent(process.env.MERCHANT_DB ?? "merchant.db", opts.tenant);
    await agent.bootstrap();
    const stock = agent.getModuleSync<StockModule>("stock");
    if (!stock) { console.error("Module stock non chargé"); await agent.shutdown(); return; }
    const tid = opts.tenant;

    if (action === "export") {
      const products = await stock.listProducts(undefined, tid);
      const csv = toCsv(products);
      if (file) {
        const fs = await import("node:fs/promises");
        await fs.writeFile(file, csv, "utf-8");
        console.log(`✅ ${products.length} produits exportés vers ${file}`);
      } else {
        console.log(csv);
      }
    } else if (action === "import") {
      if (!file) { console.error("Usage: merchant-agent csv import <fichier.csv>"); await agent.shutdown(); return; }
      const fs = await import("node:fs/promises");
      const text = await fs.readFile(file, "utf-8");
      const rows = parseCsv(text);
      let ok = 0, fail = 0;
      for (const row of rows) {
        const err = validateRow(row);
        if (err) { console.error(`❌ Ligne ignorée (${row.name}): ${err}`); fail++; continue; }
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
          console.error(`❌ Erreur sur ${row.name}: ${e instanceof Error ? e.message : e}`);
          fail++;
        }
      }
      console.log(`✅ Import terminé : ${ok} produits ajoutés, ${fail} erreurs`);
      console.log(`Modèle d'en-tête CSV : ${CSV_HEADER}`);
    } else {
      console.error("Action inconnue. Utilisez: import | export");
    }

    await agent.shutdown();
  });

program.parseAsync(process.argv).catch((error) => {
  console.error("Erreur:", error instanceof Error ? error.message : error);
  process.exit(1);
});