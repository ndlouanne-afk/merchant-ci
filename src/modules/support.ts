import type { Module, ModuleContext, Product } from "../core/types.js";

export interface FAQEntry {
  keywords: string[];
  answer: string;
  category: string;
}

export interface SupportTicket {
  id: string;
  customerName: string;
  customerPhone?: string;
  message: string;
  status: "open" | "in_progress" | "resolved";
  priority: "low" | "medium" | "high";
  category: string;
  createdAt: Date;
  resolvedAt?: Date;
  notes?: string;
}

export class SupportModule implements Module {
  name = "support";
  version = "1.0.0";

  private ctx!: ModuleContext;
  private tickets: SupportTicket[] = [];

  async init(context: ModuleContext): Promise<void> {
    this.ctx = context;
  }

  async searchProducts(query: string): Promise<Product[]> {
    return this.ctx.db.products.findAll({ search: query });
  }

  async getOrderByPhone(phone: string): Promise<unknown[]> {
    const customers = await this.ctx.db.customers.findAll({ search: phone });
    if (customers.length === 0) return [];
    const orders = await Promise.all(
      customers.map((c) => this.ctx.db.orders.findAll({ customerId: c.id }))
    );
    return orders.flat();
  }

  async createTicket(params: {
    customerName: string;
    customerPhone?: string;
    message: string;
    category?: string;
    priority?: "low" | "medium" | "high";
  }): Promise<SupportTicket> {
    const ticket: SupportTicket = {
      id: `TKT-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      customerName: params.customerName,
      customerPhone: params.customerPhone,
      message: params.message,
      status: "open",
      priority: params.priority ?? "medium",
      category: params.category ?? "general",
      createdAt: new Date(),
    };
    this.tickets.push(ticket);
    return ticket;
  }

  async resolveTicket(id: string, notes?: string): Promise<SupportTicket | null> {
    const ticket = this.tickets.find((t) => t.id === id);
    if (!ticket) return null;
    ticket.status = "resolved";
    ticket.resolvedAt = new Date();
    if (notes) ticket.notes = notes;
    return ticket;
  }

  async getOpenTickets(): Promise<SupportTicket[]> {
    return this.tickets.filter((t) => t.status !== "resolved");
  }

  generateFAQ(knowledgeBase: FAQEntry[]): FAQEntry[] {
    return knowledgeBase;
  }

  async answerQuestion(question: string, knowledgeBase: FAQEntry[]): Promise<string | null> {
    const normalized = question.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    const matches = knowledgeBase.filter((entry) =>
      entry.keywords.some((kw) => normalized.includes(kw.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")))
    );
    if (matches.length === 0) return null;
    const best = matches.sort((a, b) => {
      const aScore = a.keywords.reduce((s, kw) => s + (normalized.includes(kw.toLowerCase()) ? kw.length : 0), 0);
      const bScore = b.keywords.reduce((s, kw) => s + (normalized.includes(kw.toLowerCase()) ? kw.length : 0), 0);
      return bScore - aScore;
    })[0];
    return best.answer;
  }

  async suggestFaqCategories(): Promise<string[]> {
    return ["livraison", "paiement", "retour", "produit", "compte", "autre"];
  }
}