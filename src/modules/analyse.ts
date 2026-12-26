import type { Module, ModuleContext, Order, Product } from "../core/types.js";
import { OrderModule } from "./orders.js";

export interface SalesTrend {
  date: string;
  revenue: number;
  orders: number;
}

export class AnalyseModule implements Module {
  name = "analyse";
  version = "1.0.0";

  private ctx!: ModuleContext;

  async init(context: ModuleContext): Promise<void> {
    this.ctx = context;
  }

  async getSalesTrend(days: number = 30): Promise<SalesTrend[]> {
    const trends: SalesTrend[] = [];
    for (let i = days - 1; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const start = new Date(date); start.setHours(0, 0, 0, 0);
      const end = new Date(date); end.setHours(23, 59, 59, 999);
      const orders = await this.ctx.db.orders.getByDateRange(start, end);
      const filtered = orders.filter((o) => o.status !== "cancelled");
      trends.push({
        date: date.toISOString().split("T")[0],
        revenue: filtered.reduce((sum, o) => sum + o.total, 0),
        orders: filtered.length,
      });
    }
    return trends;
  }

  async getTopProducts(limit: number = 10): Promise<Array<{ product: string; quantity: number; revenue: number }>> {
    const orders = await this.ctx.db.orders.findAll();
    const productsMap = new Map<string, { product: string; quantity: number; revenue: number }>();
    for (const order of orders) {
      if (order.status === "cancelled") continue;
      for (const item of order.items) {
        const existing = productsMap.get(item.productId) ?? { product: item.productId, quantity: 0, revenue: 0 };
        existing.quantity += item.quantity;
        existing.revenue += item.total;
        productsMap.set(item.productId, existing);
      }
    }
    return Array.from(productsMap.values())
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, limit);
  }

  async getBestSellingProductsByQuantity(limit: number = 10): Promise<Array<{ product: string; quantity: number }>> {
    const top = await this.getTopProducts(limit);
    return top.map(({ product, quantity }) => ({ product, quantity }));
  }

  async getRevenueByPaymentMethod(): Promise<Record<string, number>> {
    const orders = await this.ctx.db.orders.findAll();
    const totals: Record<string, number> = {};
    for (const order of orders) {
      if (order.status === "cancelled") continue;
      totals[order.paymentMethod] = (totals[order.paymentMethod] ?? 0) + order.total;
    }
    return totals;
  }

  async getAverageTicket(): Promise<number> {
    const orders = await this.ctx.db.orders.findAll();
    const valid = orders.filter((o) => o.status !== "cancelled");
    if (valid.length === 0) return 0;
    return valid.reduce((sum, o) => sum + o.total, 0) / valid.length;
  }

  async getGrowthRate(days: number = 30): Promise<number> {
    const current = await this.getSalesTrend(days);
    const older = await this.getSalesTrend(days * 2);
    const currentSum = current.reduce((sum, t) => sum + t.revenue, 0);
    const olderSum = older
      .filter((t) => new Date(t.date) < new Date(Date.now() - days * 86400000))
      .reduce((sum, t) => sum + t.revenue, 0);
    if (olderSum === 0) return currentSum > 0 ? 100 : 0;
    return ((currentSum - olderSum) / olderSum) * 100;
  }

  async getStockAlerts(products: Product[]): Promise<Array<{ product: string; stock: number; minStock: number; status: string }>> {
    return products.map((p) => ({
      product: p.name,
      stock: p.stock,
      minStock: p.minStock,
      status: p.stock === 0 ? "rupture" : p.stock <= p.minStock ? "faible" : "ok",
    }));
  }

  async getInsights(): Promise<string[]> {
    const insights: string[] = [];
    const trend = await this.getSalesTrend(30);
    const totalRevenue = trend.reduce((sum, t) => sum + t.revenue, 0);
    const avgDaily = totalRevenue / trend.length;
    const maxDay = trend.reduce((best, t) => (t.revenue > best.revenue ? t : best), trend[0]);
    insights.push(`Ventes sur 30 jours : ${Math.round(totalRevenue)} FCFA (moyenne ${Math.round(avgDaily)} FCFA/jour).`);
    if (maxDay) insights.push(`Meilleur jour : ${maxDay.date} (${Math.round(maxDay.revenue)} FCFA, ${maxDay.orders} commandes).`);

    const growth = await this.getGrowthRate(30);
    insights.push(`Croissance : ${growth.toFixed(1)}% par rapport à la période précédente.`);

    const topProducts = await this.getTopProducts(3);
    if (topProducts.length > 0) {
      insights.push(`Produit le plus rentable : ${topProducts[0].product} (${Math.round(topProducts[0].revenue)} FCFA de CA).`);
    }

    return insights;
  }
}