import { randomUUID } from "node:crypto";
import type { Module, ModuleContext, Order, OrderFilters, PaymentMethod } from "../core/types.js";
import { BusinessEvents } from "../core/events.js";

export class OrderModule implements Module {
  name = "orders";
  version = "1.0.0";

  private ctx!: ModuleContext;
  private get tenantId(): string { return this.ctx?.tenantId ?? "default"; }

  async init(context: ModuleContext): Promise<void> {
    this.ctx = context;
  }

  private calculateTotals(items: Array<{ productId: string; quantity: number; unitPrice: number }>, taxRate: number, shipping = 0, discount = 0) {
    const subtotal = items.reduce((sum, i) => sum + i.quantity * i.unitPrice, 0);
    const discounted = Math.max(0, subtotal - discount);
    const tax = discounted * taxRate;
    const total = discounted + tax + shipping;
    return { subtotal, discount, tax, shipping, total };
  }

  async createOrder(params: {
    items: Array<{ productId: string; quantity: number }>;
    customerId?: string;
    customerName?: string;
    paymentMethod: PaymentMethod;
    taxRate?: number;
    shipping?: number;
    discount?: number;
    notes?: string;
    tenantId?: string;
  }): Promise<Order> {
    const tenantId = params.tenantId ?? this.tenantId;
    const products = await Promise.all(params.items.map((i) => this.ctx.db.products.findById(i.productId, tenantId)));
    if (products.some((p) => !p)) throw new Error("One or more products not found");

    const pricedItems = params.items.map((i) => {
      const p = products.find((x) => x!.id === i.productId)!;
      return { productId: p.id, productName: p.name, quantity: i.quantity, unitPrice: p.salePrice, total: p.salePrice * i.quantity };
    });

    const totals = this.calculateTotals(
      pricedItems,
      params.taxRate ?? this.ctx.config.taxRate,
      params.shipping ?? 0,
      params.discount ?? 0
    );

    const orderId = `${this.ctx.config.orderPrefix}-${Date.now()}-${randomUUID().slice(0, 6)}`;
    const now = new Date();

    const order: Order = {
      id: orderId,
      customerId: params.customerId,
      customerName: params.customerName,
      items: pricedItems,
      ...totals,
      paymentMethod: params.paymentMethod,
      paymentStatus: "pending",
      status: "confirmed",
      notes: params.notes,
      createdAt: now,
      updatedAt: now,
    };

    const created = await this.ctx.db.orders.create(order, tenantId);
    this.ctx.events.emit(BusinessEvents.ORDER_CREATED, created);
    return created;
  }

  async getOrder(id: string): Promise<Order | null> {
    return this.ctx.db.orders.findById(id, this.tenantId);
  }

  async listOrders(filters?: OrderFilters, tenantId?: string): Promise<Order[]> {
    return this.ctx.db.orders.findAll(filters, tenantId ?? this.tenantId);
  }

  async updateOrderStatus(id: string, status: Order["status"]): Promise<Order | null> {
    const order = await this.ctx.db.orders.findById(id, this.tenantId);
    if (!order) return null;
    const updated = await this.ctx.db.orders.update(id, { status }, this.tenantId);
    if (updated) {
      this.ctx.events.emit(BusinessEvents.ORDER_UPDATED, updated);
      if (status === "delivered") {
        const delivered = await this.ctx.db.orders.update(id, { deliveredAt: new Date() }, this.tenantId);
        this.ctx.events.emit(BusinessEvents.ORDER_UPDATED, delivered);
      }
      return updated;
    }
    return null;
  }

  async cancelOrder(id: string): Promise<Order | null> {
    const order = await this.ctx.db.orders.findById(id, this.tenantId);
    if (!order) return null;
    if (order.status === "delivered") throw new Error("Cannot cancel a delivered order");
    const updated = await this.ctx.db.orders.update(id, { status: "cancelled" }, this.tenantId);
    if (updated) this.ctx.events.emit(BusinessEvents.ORDER_CANCELLED, updated);
    return updated;
  }

  async markOrderPaid(id: string, method?: PaymentMethod, tenantId?: string): Promise<Order | null> {
    const t = tenantId ?? this.tenantId;
    const order = await this.ctx.db.orders.findById(id, t);
    if (!order) return null;
    const updated = await this.ctx.db.orders.update(id, {
      paymentStatus: "paid",
      paymentMethod: method ?? order.paymentMethod,
    }, t);
    if (updated) {
      this.ctx.events.emit(BusinessEvents.ORDER_PAID, updated);
      this.ctx.events.emit("cashflow:income", {
        type: "income",
        amount: updated.total,
        category: "sales",
        description: `Paiement de ${updated.id}`,
        referenceId: updated.id,
        referenceType: "order",
        date: new Date(),
        paymentMethod: updated.paymentMethod,
      });
    }
    return updated;
  }

  async getOrdersByDateRange(start: Date, end: Date): Promise<Order[]> {
    return this.ctx.db.orders.getByDateRange(start, end, this.tenantId);
  }

  async getDailySummary(date: Date): Promise<{
    orders: number;
    revenue: number;
    averageTicket: number;
  }> {
    const orders = await this.ctx.db.orders.getByDateRange(
      new Date(date.getFullYear(), date.getMonth(), date.getDate()),
      new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1),
      this.tenantId
    ).then((o) => o.filter((x) => x.status !== "cancelled"));
    const revenue = orders.reduce((sum, o) => sum + o.total, 0);
    return { orders: orders.length, revenue, averageTicket: orders.length ? revenue / orders.length : 0 };
  }
}