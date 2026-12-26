import { StockService } from "./service.js";
import type { StockRepository, StockAlert } from "./types.js";
import type { Product } from "../../core/types.js";
import type { EventEmitter } from "../../core/events.js";

export interface AlertEngineOptions {
  checkIntervalMs?: number;
  autoAcknowledgeOnReceive?: boolean;
  notifyOnRupture?: boolean;
  notifyOnCritical?: boolean;
}

export class AlertEngine {
  private stockService: StockService;
  private events: EventEmitter;
  private options: Required<AlertEngineOptions>;
  private interval: ReturnType<typeof setInterval> | null = null;
  private isRunning = false;
  private lastRuptureAlerts = new Map<string, number>();
  private tenantId: string;

  constructor(
    stockService: StockService,
    events: EventEmitter,
    options: AlertEngineOptions & { tenantId?: string } = {},
  ) {
    this.stockService = stockService;
    this.events = events;
    this.tenantId = options.tenantId ?? "default";
    this.options = {
      checkIntervalMs: options.checkIntervalMs ?? 60000,
      autoAcknowledgeOnReceive: options.autoAcknowledgeOnReceive ?? false,
      notifyOnRupture: options.notifyOnRupture ?? true,
      notifyOnCritical: options.notifyOnCritical ?? true,
    };
  }

  setTenantId(tenantId: string): void {
    this.tenantId = tenantId;
  }

  start(): void {
    if (this.isRunning) {
      return;
    }
    this.isRunning = true;

    this.runCheck().catch(err => {
      console.error("[AlertEngine] Erreur lors du contrôle initial:", err);
    });

    this.interval = setInterval(() => {
      this.runCheck().catch(err => {
        console.error("[AlertEngine] Erreur lors du contrôle:", err);
      });
    }, this.options.checkIntervalMs);
  }

  stop(): void {
    if (this.interval) {
      clearInterval(this.interval);
      this.interval = null;
    }
    this.isRunning = false;
  }

  private async runCheck(): Promise<void> {
    const lowStockProducts = await this.stockService.getLowStockProducts(this.tenantId);
    const outOfStockProducts = await this.stockService.getOutOfStockProducts(this.tenantId);

    const activeAlerts = await this.stockService.getAlerts(false, this.tenantId);

    for (const product of outOfStockProducts) {
      const lastAlertAt = this.lastRuptureAlerts.get(`${this.tenantId}::${product.id}`) ?? 0;
      const now = Date.now();
      if (now - lastAlertAt < 3600000) {
        continue;
      }
      this.lastRuptureAlerts.set(`${this.tenantId}::${product.id}`, now);
    }

    const lowStockOnly = lowStockProducts.filter(p => p.stock > 0);

    if (lowStockOnly.length > 0) {
      for (const product of lowStockOnly) {
        await this.stockService.checkProductAlert(product, undefined, undefined, this.tenantId);
      }
    }

    if (outOfStockProducts.length > 0 && this.options.notifyOnRupture) {
      const ruptureAlerts = await this.createRuptureAlerts(outOfStockProducts, this.tenantId);
      this.events.emit("alert:rupture_batch", ruptureAlerts);
    }

    if (lowStockOnly.length > 0 && this.options.notifyOnCritical) {
      const criticalAlerts = activeAlerts.filter(a => a.alertLevel === "critical" && !a.acknowledged);
      if (criticalAlerts.length > 0) {
        this.events.emit("alert:critical_batch", criticalAlerts);
      }
    }
  }

  private async createRuptureAlerts(products: Product[], tenantId: string): Promise<StockAlert[]> {
    const alerts: StockAlert[] = [];

    for (const product of products) {
      const existing = await this.stockService.getAlerts(false, tenantId);
      const existingRupture = existing.find(
        a => a.productId === product.id && a.alertLevel === "rupture" && !a.acknowledged,
      );

      if (existingRupture) {
        continue;
      }

      const alert = await this.stockService.checkProductAlert(product, undefined, undefined, tenantId);
      if (alert) {
        alerts.push(alert);
      }
    }

    return alerts;
  }

  async acknowledgeAll(alerts: StockAlert[], acknowledgedBy: string, tenantId?: string): Promise<number> {
    let count = 0;
    for (const alert of alerts) {
      if (alert.acknowledged) {
        continue;
      }
      const result = await this.stockService.acknowledgeAlert(alert.id, acknowledgedBy, tenantId);
      if (result) {
        count++;
      }
    }
    return count;
  }

  async acknowledgeCritical(by: string): Promise<number> {
    const criticalAlerts = await this.stockService.getAlerts(false, this.tenantId);
    const toAck = criticalAlerts.filter(a => a.alertLevel === "critical" || a.alertLevel === "rupture");
    return this.acknowledgeAll(toAck, by, this.tenantId);
  }

  getStatus(): {
    running: boolean;
    checkIntervalMs: number;
    tenantId: string;
    lastCheck?: Date;
  } {
    return {
      running: this.isRunning,
      checkIntervalMs: this.options.checkIntervalMs,
      tenantId: this.tenantId,
    };
  }
}