import type { Module, ModuleContext } from "../core/types.js";
import { BusinessEvents } from "../core/events.js";

export interface NotificationConfig {
  enabled: boolean;
  abandonedCartReminderMinutes: number;
  lowStockAlertEnabled: boolean;
  orderConfirmationEnabled: boolean;
  dailyReportEnabled: boolean;
}

const DEFAULT_CONFIG: NotificationConfig = {
  enabled: true,
  abandonedCartReminderMinutes: 30,
  lowStockAlertEnabled: true,
  orderConfirmationEnabled: true,
  dailyReportEnabled: true,
};

// A pluggable WhatsApp sender. The bot injects the real client sender.
export type WhatsAppSender = (to: string, message: string) => Promise<boolean>;

export class NotificationsModule implements Module {
  name = "notifications";
  version = "1.0.0";

  private ctx!: ModuleContext;
  private config: NotificationConfig = { ...DEFAULT_CONFIG };
  private sender: WhatsAppSender | null = null;
  private abandonedCartTimer: NodeJS.Timeout | null = null;

  async init(context: ModuleContext): Promise<void> {
    this.ctx = context;
    // Load persisted config if present
    const persisted = await context.db.config.get();
    if (persisted) {
      const pc = persisted as any;
      this.config = {
        ...DEFAULT_CONFIG,
        enabled: typeof pc.notificationsEnabled === "boolean" ? pc.notificationsEnabled : DEFAULT_CONFIG.enabled,
        abandonedCartReminderMinutes:
          typeof pc.abandonedCartReminderMinutes === "number" ? pc.abandonedCartReminderMinutes : DEFAULT_CONFIG.abandonedCartReminderMinutes,
        lowStockAlertEnabled:
          typeof pc.lowStockAlertEnabled === "boolean" ? pc.lowStockAlertEnabled : DEFAULT_CONFIG.lowStockAlertEnabled,
        orderConfirmationEnabled:
          typeof pc.orderConfirmationEnabled === "boolean" ? pc.orderConfirmationEnabled : DEFAULT_CONFIG.orderConfirmationEnabled,
        dailyReportEnabled:
          typeof pc.dailyReportEnabled === "boolean" ? pc.dailyReportEnabled : DEFAULT_CONFIG.dailyReportEnabled,
      };
    }

    // Listen for WhatsApp message requests from other modules
    this.ctx.events.on(BusinessEvents.WHATSAPP_MESSAGE_SENT, (payload: unknown) => {
      const p = payload as { to?: string; message?: string; orderId?: string };
      if (p?.to && p?.message) {
        void this.sendWhatsApp(p.to, p.message);
      }
    });

    // Low stock alerts
    this.ctx.events.on(BusinessEvents.PRODUCT_LOW_STOCK, (products: unknown) => {
      if (!this.config.lowStockAlertEnabled) return;
      const list = products as Array<{ id: string; name: string; stock: number; minStock: number }>;
      if (!list || list.length === 0) return;
      const merchantPhone = this.getMerchantPhone();
      const lines = list.map((p) => `• ${p.name} — ${p.stock} restant(s) (min ${p.minStock})`).join("\n");
      const msg = `⚠️ *Alerte stock bas*\n\n${lines}\n\nPensez à réapprovisionner.`;
      void this.sendWhatsApp(merchantPhone, msg);
    });

    // Order paid confirmation is handled via ORDER_PAID event (automatisation also emits WHATSAPP_MESSAGE_SENT)
    this.ctx.events.on(BusinessEvents.ORDER_PAID, (order: unknown) => {
      if (!this.config.orderConfirmationEnabled) return;
      const o = order as { id: string; customerName?: string; total: number; customerId?: string };
      if (o?.customerId) {
        const msg = `✅ *Commande ${o.id} confirmée*\nMerci ${o.customerName ?? "cher client"} ! Total : ${o.total} FCFA. Votre facture a été générée.`;
        void this.sendWhatsApp(o.customerId, msg);
      }
    });

    // Abandoned cart reminders (poll pending orders older than threshold)
    this.startAbandonedCartReminder();
  }

  setWhatsAppSender(sender: WhatsAppSender): void {
    this.sender = sender;
  }

  private getMerchantPhone(): string {
    return "+225 07 00 75 96 87";
  }

  private async sendWhatsApp(to: string, message: string): Promise<boolean> {
    if (!this.config.enabled) return false;
    if (!this.sender) {
      this.ctx.logger.warn("WhatsApp sender not configured; message queued in memory only", { to });
      return false;
    }
    try {
      const ok = await this.sender(to, message);
      if (ok) this.ctx.logger.info(`Notification WhatsApp envoyée à ${to}`, { preview: message.slice(0, 60) });
      else this.ctx.logger.warn(`Échec envoi WhatsApp à ${to}`);
      return ok;
    } catch (err) {
      this.ctx.logger.error(`Erreur envoi WhatsApp à ${to}: ${err instanceof Error ? err.message : err}`);
      return false;
    }
  }

  // Public helper for manual notifications
  async notify(to: string, message: string): Promise<boolean> {
    return this.sendWhatsApp(to, message);
  }

  async notifyOrderCreated(order: { id: string; customerName?: string; total: number; customerId?: string }): Promise<void> {
    if (!order.customerId) return;
    const msg =
      `✅ *Commande enregistrée*\n` +
      `• N° ${order.id}\n` +
      `• Client : ${order.customerName ?? "Client"}\n` +
      `• Total : ${order.total} FCFA\n` +
      `Statut : en attente de paiement. Répondez *PAIEMENT* pour confirmer.`;
    await this.sendWhatsApp(order.customerId, msg);
  }

  async notifyOrderPaid(order: { id: string; customerName?: string; total: number; customerId?: string }): Promise<void> {
    if (!order.customerId) return;
    const msg = `✅ *Commande ${order.id} confirmée*\nMerci ${order.customerName ?? "cher client"} ! Total : ${order.total} FCFA. Votre facture a été générée.`;
    await this.sendWhatsApp(order.customerId, msg);
  }

  async notifyLowStock(products: Array<{ name: string; stock: number; minStock: number }>): Promise<void> {
    if (!this.config.lowStockAlertEnabled || products.length === 0) return;
    const lines = products.map((p) => `• ${p.name} — ${p.stock} restant(s) (min ${p.minStock})`).join("\n");
    const msg = `⚠️ *Alerte stock bas*\n\n${lines}\n\nPensez à réapprovisionner.`;
    await this.sendWhatsApp(this.getMerchantPhone(), msg);
  }

  async notifyAbandonedCarts(): Promise<number> {
    try {
      const pending = (await this.ctx.db.orders.findAll({ paymentStatus: "pending" })) ?? [];
      const now = Date.now();
      const thresholdMs = this.config.abandonedCartReminderMinutes * 60 * 1000;
      let sent = 0;
      for (const order of pending) {
        const age = now - new Date(order.createdAt).getTime();
        if (age >= thresholdMs && order.customerId) {
          const msg =
            `🛒 *Rappel* — Vous avez une commande en attente de paiement\n` +
            `• N° ${order.id}\n` +
            `• Total : ${order.total} FCFA\n` +
            `Répondez *PAIEMENT* pour finaliser, ou ignorez pour annuler.`;
          const ok = await this.sendWhatsApp(order.customerId, msg);
          if (ok) sent++;
        }
      }
      return sent;
    } catch (err) {
      this.ctx.logger.error(`Erreur relance paniers: ${err instanceof Error ? err.message : err}`);
      return 0;
    }
  }

  private startAbandonedCartReminder(): void {
    const intervalMs = Math.max(5, this.config.abandonedCartReminderMinutes) * 60 * 1000;
    this.abandonedCartTimer = setInterval(() => {
      void this.notifyAbandonedCarts();
    }, intervalMs);
  }

  async stop(): Promise<void> {
    if (this.abandonedCartTimer) {
      clearInterval(this.abandonedCartTimer);
      this.abandonedCartTimer = null;
    }
  }

  getConfig(): NotificationConfig {
    return { ...this.config };
  }

  async updateConfig(patch: Partial<NotificationConfig>): Promise<void> {
    this.config = { ...this.config, ...patch };
    await this.ctx.db.config.set({ notificationsEnabled: this.config.enabled } as any);
  }
}
