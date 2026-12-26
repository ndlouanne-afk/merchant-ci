import { randomUUID } from "node:crypto";
import type { BusinessConfig, Module, ModuleContext, Product } from "../core/types.js";
import { BusinessEvents } from "../core/events.js";

export interface AutomatisationConfig {
  reorderThresholdMultiplier: number; // ex. 2.0 = commander 2x le stock min
  reorderDefaultQuantity: number;
  lowStockAlertThreshold: number; // alerte si stock <= minStock * threshold
  dailyReportHour: number; // heure du rapport quotidien (0-23)
  priceMarginTarget: number; // marge cible en %
  autoInvoiceOnPaid: boolean;
  whatsappOrderConfirmation: boolean;
}

const DEFAULT_CONFIG: AutomatisationConfig = {
  reorderThresholdMultiplier: 2.0,
  reorderDefaultQuantity: 10,
  lowStockAlertThreshold: 1.0,
  dailyReportHour: 18,
  priceMarginTarget: 40,
  autoInvoiceOnPaid: true,
  whatsappOrderConfirmation: true,
};

export class AutomatisationModule implements Module {
  name = "automatisation";
  version = "1.0.0";

  private ctx!: ModuleContext;
  private agent: any = null;
  private config: AutomatisationConfig = { ...DEFAULT_CONFIG };
  private dailyReportTimer: NodeJS.Timeout | null = null;

  async init(context: ModuleContext): Promise<void> {
    this.ctx = context;
    // Charger la config d'automatisation persistée (fusionnée dans business_config)
    const persisted = await context.db.config.get();
    if (persisted) {
      const pc = persisted as any;
      this.config = {
        ...DEFAULT_CONFIG,
        reorderThresholdMultiplier: typeof pc.reorderThresholdMultiplier === "number" ? pc.reorderThresholdMultiplier : DEFAULT_CONFIG.reorderThresholdMultiplier,
        reorderDefaultQuantity: typeof pc.reorderDefaultQuantity === "number" ? pc.reorderDefaultQuantity : DEFAULT_CONFIG.reorderDefaultQuantity,
        lowStockAlertThreshold: typeof pc.lowStockAlertThreshold === "number" ? pc.lowStockAlertThreshold : DEFAULT_CONFIG.lowStockAlertThreshold,
        dailyReportHour: typeof pc.dailyReportHour === "number" ? pc.dailyReportHour : DEFAULT_CONFIG.dailyReportHour,
        priceMarginTarget: typeof pc.priceMarginTarget === "number" ? pc.priceMarginTarget : DEFAULT_CONFIG.priceMarginTarget,
        autoInvoiceOnPaid: typeof pc.autoInvoiceOnPaid === "boolean" ? pc.autoInvoiceOnPaid : DEFAULT_CONFIG.autoInvoiceOnPaid,
        whatsappOrderConfirmation: typeof pc.whatsappOrderConfirmation === "boolean" ? pc.whatsappOrderConfirmation : DEFAULT_CONFIG.whatsappOrderConfirmation,
      };
    }
    this.ctx.events.on(BusinessEvents.ORDER_PAID, (order) => this.onOrderPaid(order));
    this.ctx.events.on(BusinessEvents.PRODUCT_LOW_STOCK, (products) => this.onLowStock(products as Product[]));
    this.scheduleDailyReport();
  }

  // 1. Réapprovisionnement automatique
  async autoReorder(productId: string, quantity?: number): Promise<{ productId: string; quantity: number; status: string }> {
    const product = await this.ctx.db.products.findById(productId);
    if (!product) throw new Error(`Produit ${productId} introuvable`);
    const qty = quantity ?? Math.max(this.config.reorderDefaultQuantity, product.minStock * this.config.reorderThresholdMultiplier);
    const purchaseOrder = {
      id: randomUUID(),
      supplierId: null,
      supplierName: "Fournisseur auto",
      items: [{ productId: product.id, productName: product.name, quantity: qty, unitCost: product.purchasePrice, totalCost: product.purchasePrice * qty }],
      subtotal: product.purchasePrice * qty,
      tax: 0,
      shipping: 0,
      total: product.purchasePrice * qty,
      status: "draft" as const,
      expectedDate: new Date(Date.now() + 7 * 24 * 3600 * 1000),
      notes: `Réappro auto - stock ${product.stock} <= min ${product.minStock}`,
    };
    const created = await this.ctx.db.products.createPurchaseOrder(purchaseOrder as any);
    this.ctx.logger.info(`Réappro auto créé pour ${product.name}: ${qty} unités`, { poId: created.id });
    this.ctx.events.emit(BusinessEvents.PURCHASE_ORDER_CREATED, created);
    return { productId, quantity: qty, status: "created" };
  }

  async checkAndReorderAll(): Promise<{ reordered: string[] }> {
    const low = await this.ctx.db.products.getLowStock();
    const reordered: string[] = [];
    for (const p of low) {
      if (p.stock <= p.minStock * this.config.lowStockAlertThreshold) {
        await this.autoReorder(p.id);
        reordered.push(p.id);
      }
    }
    return { reordered };
  }

  // 2. Calcul de marge/prix
  async recalculatePricing(productId: string): Promise<{ productId: string; suggestedPrice: number; currentMargin: number; advice: string }> {
    const product = await this.ctx.db.products.findById(productId);
    if (!product) throw new Error(`Produit ${productId} introuvable`);
    const { PricingModule } = await import("./pricing.js");
    const pricing = new PricingModule();
    await pricing.init(this.ctx);
    const suggestedPrice = pricing.suggestPrice(product, this.config.priceMarginTarget);
    const margin = suggestedPrice - product.purchasePrice;
    const marginPercent = (margin / suggestedPrice) * 100;
    let advice = "Prix OK";
    if (marginPercent < 20) advice = "Marge faible - augmenter le prix";
    else if (marginPercent < this.config.priceMarginTarget) advice = "Marge sous la cible - ajuster";
    else advice = "Excellente marge";
    await this.ctx.db.products.update(productId, { salePrice: suggestedPrice });
    return { productId, suggestedPrice, currentMargin: marginPercent, advice };
  }

  async applyPricingToAll(): Promise<{ updated: number }> {
    const products = await this.ctx.db.products.findAll();
    let updated = 0;
    for (const p of products) {
      await this.recalculatePricing(p.id);
      updated++;
    }
    return { updated };
  }

  // 3. Génération de factures
  async generateInvoice(orderId: string): Promise<{ invoiceId: string; orderId: string; total: number }> {
    const order = await this.ctx.db.orders.findById(orderId);
    if (!order) throw new Error(`Commande ${orderId} introuvable`);
    const invoiceId = `FAC-${Date.now()}-${randomUUID().slice(0, 6)}`;
    const invoice = {
      id: invoiceId,
      orderId: order.id,
      customerId: order.customerId,
      customerName: order.customerName,
      items: order.items,
      subtotal: order.subtotal,
      discount: order.discount,
      tax: order.tax,
      shipping: order.shipping,
      total: order.total,
      paymentMethod: order.paymentMethod,
      paymentStatus: order.paymentStatus,
      status: "issued",
      createdAt: new Date(),
    };
    // No invoices repository in Database; keep invoice as in-memory/event payload only.
    this.ctx.logger.info(`Facture ${invoiceId} générée pour commande ${orderId}`);
    this.ctx.events.emit(BusinessEvents.INVOICE_GENERATED, invoice);
    return { invoiceId, orderId, total: order.total };
  }

  // 4. Alertes stock bas
  async onLowStock(products: Product[]): Promise<void> {
    for (const p of products) {
      this.ctx.logger.warn(`STOCK BAS: ${p.name} (stock=${p.stock}, min=${p.minStock})`);
      this.ctx.events.emit(BusinessEvents.NOTIFICATION_SENT, {
        type: "low_stock",
        productId: p.id,
        productName: p.name,
        stock: p.stock,
        minStock: p.minStock,
        message: `Stock bas pour ${p.name}: ${p.stock} restant(s) (min ${p.minStock})`,
      });
    }
    await this.checkAndReorderAll();
  }

  // 5. Encaissement / commandes WhatsApp
  async onOrderPaid(order: any): Promise<void> {
    if (this.config.autoInvoiceOnPaid) {
      await this.generateInvoice(order.id);
    }
    if (this.config.whatsappOrderConfirmation) {
      this.ctx.events.emit(BusinessEvents.WHATSAPP_MESSAGE_SENT, {
        to: order.customerId,
        message: `Merci pour votre commande ${order.id} ! Total: ${order.total} FCFA. Votre facture a été générée.`,
        orderId: order.id,
      });
    }
    // mise à jour du cashflow
    await this.ctx.db.cashFlow.create({
      type: "income",
      amount: order.total,
      category: "sales",
      description: `Paiement commande ${order.id}`,
      referenceId: order.id,
      referenceType: "order",
      date: new Date(),
      paymentMethod: order.paymentMethod,
    } as any);
  }

  async createWhatsAppOrder(params: {
    customerPhone: string;
    items: Array<{ productId: string; quantity: number }>;
    paymentMethod?: string;
  }): Promise<{ orderId: string; total: number; whatsappMessage: string }> {
    const { OrderModule } = await import("./orders.js");
    const orders = new OrderModule();
    await orders.init(this.ctx);
    const order = await orders.createOrder({
      items: params.items,
      paymentMethod: (params.paymentMethod ?? "cash") as any,
    });
    const msg = `Commande ${order.id} créée. Total: ${order.total} FCFA. Répondez PAIEMENT pour confirmer.`;
    this.ctx.events.emit(BusinessEvents.WHATSAPP_MESSAGE_SENT, { to: params.customerPhone, message: msg, orderId: order.id });
    return { orderId: order.id, total: order.total, whatsappMessage: msg };
  }

  // 6. Rapport quotidien
  async generateDailyReport(): Promise<{
    date: string;
    orders: number;
    revenue: number;
    lowStock: number;
    newProducts: number;
    whatsappMessage?: string;
  }> {
    const today = new Date();
    const start = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const end = new Date(start.getTime() + 24 * 3600 * 1000);
    const orders = await this.ctx.db.orders.getByDateRange(start, end);
    const revenue = orders.reduce((s, o) => s + o.total, 0);
    const low = await this.ctx.db.products.getLowStock();
    const products = await this.ctx.db.products.findAll();
    const newProducts = products.filter((p) => p.createdAt >= start).length;
    const report = {
      date: start.toISOString().split("T")[0],
      orders: orders.length,
      revenue,
      lowStock: low.length,
      newProducts,
    };
    const text =
      `📊 *Rapport du ${start.toLocaleDateString("fr-FR")}*\n\n` +
      `🧾 Commandes : ${orders.length}\n` +
      `💰 Chiffre d'affaires : ${revenue} FCFA\n` +
      `⚠️ Alertes de stock bas : ${low.length}\n` +
      `🆕 Nouveaux produits : ${newProducts}`;

    this.ctx.logger.info("Rapport quotidien", report);
    this.ctx.events.emit(BusinessEvents.DAILY_REPORT_GENERATED, report);
    return { ...report, whatsappMessage: text };
  }

  private scheduleDailyReport(): void {
    const now = new Date();
    const target = new Date(now);
    target.setHours(this.config.dailyReportHour, 0, 0, 0);
    if (target <= now) target.setDate(target.getDate() + 1);
    const delay = target.getTime() - now.getTime();
    this.dailyReportTimer = setTimeout(async () => {
      await this.generateDailyReport();
      this.scheduleDailyReport();
    }, delay);
  }

  async stop(): Promise<void> {
    if (this.dailyReportTimer) {
      clearTimeout(this.dailyReportTimer);
      this.dailyReportTimer = null;
    }
  }

  getConfig(): AutomatisationConfig {
    return { ...this.config };
  }

  async updateConfig(patch: Partial<AutomatisationConfig>): Promise<void> {
    this.config = { ...this.config, ...patch };
    await this.ctx.db.config.set({ ...this.config } as unknown as Partial<BusinessConfig>);
  }
}