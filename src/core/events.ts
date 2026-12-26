export type EventListener = (...args: unknown[]) => void;

export class EventEmitter {
  private events: Map<string, Set<EventListener>> = new Map();

  on(event: string, listener: EventListener): void {
    if (!this.events.has(event)) {
      this.events.set(event, new Set());
    }
    this.events.get(event)!.add(listener);
  }

  off(event: string, listener: EventListener): void {
    const listeners = this.events.get(event);
    if (listeners) {
      listeners.delete(listener);
    }
  }

  emit(event: string, ...args: unknown[]): void {
    const listeners = this.events.get(event);
    if (listeners) {
      for (const listener of listeners) {
        try {
          listener(...args);
        } catch (error) {
          console.error(`Error in event listener for ${event}:`, error);
        }
      }
    }
  }

  once(event: string, listener: EventListener): void {
    const onceListener = (...args: unknown[]) => {
      this.off(event, onceListener);
      listener(...args);
    };
    this.on(event, onceListener);
  }

  removeAllListeners(event?: string): void {
    if (event) {
      this.events.delete(event);
    } else {
      this.events.clear();
    }
  }

  listenerCount(event: string): number {
    return this.events.get(event)?.size ?? 0;
  }
}

export const BusinessEvents = {
  PRODUCT_CREATED: "product:created",
  PRODUCT_UPDATED: "product:updated",
  PRODUCT_DELETED: "product:deleted",
  PRODUCT_LOW_STOCK: "product:low_stock",
  ORDER_CREATED: "order:created",
  ORDER_UPDATED: "order:updated",
  ORDER_PAID: "order:paid",
  ORDER_CANCELLED: "order:cancelled",
  CUSTOMER_CREATED: "customer:created",
  CUSTOMER_UPDATED: "customer:updated",
  EXPENSE_CREATED: "expense:created",
  EXPENSE_UPDATED: "expense:updated",
  CASH_FLOW_INCOME: "cashflow:income",
  CASH_FLOW_EXPENSE: "cashflow:expense",
  DAILY_REPORT: "report:daily",
  WEEKLY_REPORT: "report:weekly",
  MONTHLY_REPORT: "report:monthly",
  PURCHASE_ORDER_CREATED: "purchase_order:created",
  INVOICE_GENERATED: "invoice:generated",
  NOTIFICATION_SENT: "notification:sent",
  WHATSAPP_MESSAGE_SENT: "whatsapp:message_sent",
  DAILY_REPORT_GENERATED: "report:daily_generated",
} as const;

export type BusinessEvent = (typeof BusinessEvents)[keyof typeof BusinessEvents];