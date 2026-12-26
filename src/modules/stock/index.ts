import { StockService } from "./service.js";
import { AlertEngine } from "./alert-engine.js";
import { EventEmitter, BusinessEvents } from "../../core/events.js";
import { DemoStockRepository } from "./demo-repository.js";
import { getStockAlertMessage } from "./nouchi.js";

export interface StockApp {
  stockService: StockService;
  alertEngine: AlertEngine;
  repository: DemoStockRepository;
  events: EventEmitter;
}

export function createStockApp(tenantId?: string): StockApp {
  const repository = new DemoStockRepository();
  const events = new EventEmitter();
  const stockService = new StockService(repository, events);
  const alertEngine = new AlertEngine(stockService, events, {
    checkIntervalMs: 30000,
    tenantId,
  });

  // Brancher ORDER_CREATED aux alertes de stock avec contexte acheteur
  events.on(BusinessEvents.ORDER_CREATED, async (order: any) => {
    if (!order || !order.items) return;

    let customerPhone: string | undefined;
    // Récupérer le téléphone client via customerId
    if (order.customerId) {
      // Chercher le client dans la base si disponible
      // On tente via l'event context si présent
      if (order.customer && order.customer.phone) {
        customerPhone = order.customer.phone;
      }
    }

    const customerName: string | undefined = order.customerName;

    for (const item of order.items) {
      const product = await repository.findById(item.productId, tenantId);
      if (!product) continue;

      // Simuler la sortie de stock (la commande épuise le stock)
      const newStock = Math.max(0, product.stock - item.quantity);
      const updatedProduct = await repository.update(product.id, { stock: newStock }, tenantId);

      if (updatedProduct) {
        await stockService.checkProductAlert(updatedProduct, customerName, customerPhone, tenantId);
      }
    }
  });

  alertEngine.start();

  return { stockService, alertEngine, repository, events };
}

export { DemoStockRepository, StockService, AlertEngine };
