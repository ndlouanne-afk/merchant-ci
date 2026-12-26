import type { Module, ModuleContext, Customer } from "../core/types.js";
import { BusinessEvents } from "../core/events.js";

export interface PromoCampaign {
  id: string;
  name: string;
  type: "discount_percent" | "discount_amount" | "buy_x_get_y" | "free_shipping";
  value: number;
  minOrderAmount?: number;
  startDate: Date;
  endDate: Date;
  productIds?: string[];
  active: boolean;
}

export class MarketingModule implements Module {
  name = "marketing";
  version = "1.0.0";

  private ctx!: ModuleContext;
  private campaigns: PromoCampaign[] = [];

  async init(context: ModuleContext): Promise<void> {
    this.ctx = context;
    this.ctx.events.on(BusinessEvents.ORDER_PAID, async (order: unknown) => {
      const o = order as { customerId?: string; total: number };
      if (o.customerId) {
        const [totalSpent, ordersCount] = await Promise.all([
          this.getCustomerTotalSpent(o.customerId),
          this.getCustomerOrdersCount(o.customerId),
        ]);
        await this.ctx.db.customers.update(o.customerId, { totalSpent, ordersCount });
      }
    });
  }

  private async getCustomerTotalSpent(customerId: string): Promise<number> {
    const orders = await this.ctx.db.orders.findAll({ customerId });
    return orders.filter((o) => o.status !== "cancelled").reduce((sum, o) => sum + o.total, 0);
  }

  private async getCustomerOrdersCount(customerId: string): Promise<number> {
    const orders = await this.ctx.db.orders.findAll({ customerId });
    return orders.filter((o) => o.status !== "cancelled").length;
  }

  async getCustomers(filters?: { city?: string; hasOrders?: boolean; minOrders?: number }): Promise<Customer[]> {
    const customers = await this.ctx.db.customers.findAll(filters);
    if (filters?.minOrders) {
      return customers.filter((c) => c.ordersCount >= filters.minOrders!);
    }
    return customers;
  }

  async registerCustomer(name: string, phone?: string, email?: string): Promise<Customer> {
    const customer = await this.ctx.db.customers.create({ name, phone, email, tags: [], totalSpent: 0, ordersCount: 0 });
    this.ctx.events.emit(BusinessEvents.CUSTOMER_CREATED, customer);
    return customer;
  }

  async getLoyalCustomers(minOrders: number = 5): Promise<Customer[]> {
    return this.ctx.db.customers.getTopCustomers(50).then((all) => all.filter((c) => c.ordersCount >= minOrders));
  }

  async getAtRiskCustomers(daysInactive: number = 30): Promise<Customer[]> {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - daysInactive);
    const all = await this.ctx.db.customers.findAll({ hasOrders: true });
    return all.filter((c) => !c.lastOrderAt || c.lastOrderAt < cutoff);
  }

  async getTopCustomers(limit: number = 10): Promise<Customer[]> {
    return this.ctx.db.customers.getTopCustomers(limit);
  }

  createCampaign(campaign: PromoCampaign): PromoCampaign {
    this.campaigns.push(campaign);
    return campaign;
  }

  listCampaigns(): PromoCampaign[] {
    return this.campaigns;
  }

  async getActiveCampaigns(now: Date = new Date()): Promise<PromoCampaign[]> {
    return this.campaigns.filter(
      (c) => c.active && c.startDate <= now && c.endDate >= now
    );
  }

  async applyPromo(orderTotal: number, now: Date = new Date()): Promise<number> {
    const active = await this.getActiveCampaigns(now);
    if (active.length === 0) return orderTotal;
    const applicable = active
      .filter((c) => !c.minOrderAmount || orderTotal >= c.minOrderAmount)
      .sort((a, b) => b.value - a.value);
    if (applicable.length === 0) return orderTotal;
    const promo = applicable[0];
    switch (promo.type) {
      case "discount_percent":
        return orderTotal * (1 - promo.value / 100);
      case "discount_amount":
        return Math.max(0, orderTotal - promo.value);
      case "free_shipping":
        return orderTotal;
      default:
        return orderTotal;
    }
  }

  async suggestFidelizationOffer(customer: Customer): Promise<string> {
    if (customer.ordersCount >= 10) {
      return `Félicitations ${customer.name.split(" ")[0]} ! Vous avez déjà ${customer.ordersCount} commandes avec nous. Profitez de notre offre VIP : -10% sur votre prochaine commande + livraison offerte.`;
    }
    if (customer.ordersCount >= 5) {
      return `Bonjour ${customer.name.split(" ")[0]} ! Merci pour vos ${customer.ordersCount} commandes. Découvrez nos nouveautés et profitez de -5% avec votre code VIP5.`;
    }
    if (customer.ordersCount > 0) {
      return `Salut ${customer.name.split(" ")[0]} ! Nous avons de beau nouveautés pour vous. Dites-nous ce que vous cherchez et on vous aide à choisir.`;
    }
    return `Bonjour ${customer.name.split(" ")[0]} ! Bienvenue chez nous. Découvrez notre catalogue et faites votre première commande.`;
  }

  async generateReactivationOffer(daysInactive: number = 45): Promise<string> {
    return `Offre spéciale de retour ! Après ${daysInactive} jours sans commande, nous offrons -15% sur votre prochaine commande. Code RETOUR15.`;
  }

  async suggestPromotion(items: Array<{ name: string; price: number; stock: number }>): Promise<string> {
    const cheapest = [...items].sort((a, b) => a.price - b.price)[0];
    const cheapestStock = [...items].sort((a, b) => a.stock - b.stock)[0];
    return `Nos meilleures offres : ${cheapest.name} à ${Math.round(cheapest.price)} FCFA. Et attention, ${cheapestStock.name} est en dernière stock : vous pouvez le commander avant qu'il ne parte.`;
  }

  async estimateCampaignReach(targetCustomers: number, conversionRate: number, avgOrderValue: number): Promise<{
    expectedOrders: number;
    expectedRevenue: number;
  }> {
    return {
      expectedOrders: Math.round(targetCustomers * conversionRate),
      expectedRevenue: Math.round(targetCustomers * conversionRate * avgOrderValue),
    };
  }
}