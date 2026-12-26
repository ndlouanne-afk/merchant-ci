import type { Module, ModuleContext, Product, ProductFilters } from "../../core/types.js";
import { BusinessEvents } from "../../core/events.js";
import { StockService } from "./service.js";

export class StockModule implements Module {
  name = "stock";
  version = "1.0.0";

  private ctx!: ModuleContext;
  private stockService!: StockService;

  async init(context: ModuleContext): Promise<void> {
    this.ctx = context;
    const tenantId = context.tenantId ?? "default";
    this.stockService = new StockService(context.db as any, context.events);
    this.ctx.events.on(BusinessEvents.PRODUCT_CREATED, () => this.checkLowStock(tenantId));
    // Brancher ORDER_CREATED aux alertes de stock avec contexte acheteur
    this.ctx.events.on(BusinessEvents.ORDER_CREATED, async (order: any) => {
      if (!order || !order.items) return;

      let customerPhone: string | undefined;
      if (order.customerId && this.ctx.db.customers) {
        try {
          const customer = await this.ctx.db.customers.findById(order.customerId, tenantId);
          if (customer && customer.phone) customerPhone = customer.phone;
        } catch {
          // ignore
        }
      }
      const customerName: string | undefined = order.customerName;

      for (const item of order.items) {
        const product = await this.ctx.db.products.findById(item.productId, tenantId);
        if (!product) continue;

        const newStock = Math.max(0, product.stock - item.quantity);
        const updatedProduct = await this.ctx.db.products.update(product.id, { stock: newStock }, tenantId);

        if (updatedProduct) {
          await this.stockService.checkProductAlert(updatedProduct, customerName, customerPhone, tenantId);
        }
      }
    });
  }

  async checkLowStock(tenantId?: string): Promise<void> {
    const low = await this.ctx.db.products.getLowStock(tenantId);
    if (low.length === 0) return;
    this.ctx.logger.warn(`${low.length} product(s) below minimum stock`, { products: low.map((p) => p.name) });
    this.ctx.events.emit(BusinessEvents.PRODUCT_LOW_STOCK, low);
  }

  async addProduct(data: Omit<Product, "id" | "createdAt" | "updatedAt">, tenantId?: string): Promise<Product> {
    const created = await this.ctx.db.products.create(data, tenantId);
    this.ctx.events.emit(BusinessEvents.PRODUCT_CREATED, created);
    return created;
  }

  async updateProduct(id: string, data: Partial<Product>, tenantId?: string): Promise<Product | null> {
    const updated = await this.ctx.db.products.update(id, data, tenantId);
    if (updated) this.ctx.events.emit(BusinessEvents.PRODUCT_UPDATED, updated);
    return updated;
  }

  async removeProduct(id: string, tenantId?: string): Promise<boolean> {
    const ok = await this.ctx.db.products.delete(id, tenantId);
    if (ok) this.ctx.events.emit(BusinessEvents.PRODUCT_DELETED, id);
    return ok;
  }

  async getStockValue(tenantId?: string): Promise<number> {
    return this.ctx.db.products.getStockValue(tenantId);
  }

  async listProducts(filters?: ProductFilters, tenantId?: string): Promise<Product[]> {
    return this.ctx.db.products.findAll(filters, tenantId);
  }

  async lowStockProducts(tenantId?: string): Promise<Product[]> {
    return this.ctx.db.products.getLowStock(tenantId);
  }

  async getProduct(id: string, tenantId?: string): Promise<Product | null> {
    return this.ctx.db.products.findById(id, tenantId);
  }

  async adjustStock(id: string, quantity: number, reason?: string, tenantId?: string): Promise<Product | null> {
    const product = await this.ctx.db.products.findById(id, tenantId);
    if (!product) return null;
    const newStock = Math.max(0, product.stock + quantity);
    const updated = await this.ctx.db.products.update(id, { stock: newStock }, tenantId);
    if (updated) {
      this.ctx.events.emit(BusinessEvents.PRODUCT_UPDATED, { ...updated, adjustmentReason: reason, previousStock: product.stock });
      if (updated.stock <= updated.minStock) await this.checkLowStock(tenantId);
    }
    return updated;
  }

  async restock(id: string, quantity: number, tenantId?: string): Promise<Product | null> {
    return this.adjustStock(id, quantity, "restock", tenantId);
  }

  async sellProduct(productId: string, quantity: number, tenantId?: string): Promise<Product | null> {
    const product = await this.ctx.db.products.findById(productId, tenantId);
    if (!product) return null;
    if (product.stock < quantity) {
      throw new Error(`Insufficient stock for ${product.name}: have ${product.stock}, need ${quantity}`);
    }
    return this.adjustStock(productId, -quantity, "sale", tenantId);
  }

  async getInventoryReport(tenantId?: string): Promise<{
    totalProducts: number;
    totalStockValue: number;
    lowStockCount: number;
    totalSoldOut: number;
  }> {
    const products = await this.ctx.db.products.findAll(undefined, tenantId);
    const low = await this.ctx.db.products.getLowStock(tenantId);
    return {
      totalProducts: products.length,
      totalStockValue: await this.getStockValue(tenantId),
      lowStockCount: low.length,
      totalSoldOut: products.filter((p) => p.stock === 0).length,
    };
  }
}