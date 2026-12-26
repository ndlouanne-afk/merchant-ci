import { EventEmitter, BusinessEvents } from "../../core/events.js";
import { NouchiTerms, getStockAlertMessage } from "./nouchi.js";
import type {
  StockRepository,
  StockMovement,
  StockAlert,
  Supplier,
  PurchaseOrder,
} from "./types.js";
import type { Product } from "../../core/types.js";

export class StockService {
  private repository: StockRepository;
  private events: EventEmitter;

  constructor(repository: StockRepository, events: EventEmitter) {
    this.repository = repository;
    this.events = events;
  }

  async addProduct(productData: Omit<Product, "id" | "createdAt" | "updatedAt">, tenantId?: string): Promise<Product> {
    const product = await this.repository.create(productData, tenantId);
    this.events.emit(BusinessEvents.PRODUCT_CREATED, product);
    this.checkProductAlert(product, undefined, undefined, tenantId);
    return product;
  }

  async updateProduct(id: string, data: Partial<Product>, tenantId?: string): Promise<Product | null> {
    const product = await this.repository.update(id, data, tenantId);
    if (product) {
      this.events.emit(BusinessEvents.PRODUCT_UPDATED, product);
      this.checkProductAlert(product, undefined, undefined, tenantId);
    }
    return product;
  }

  async recordMovement(
    productId: string,
    type: StockMovement["type"],
    quantity: number,
    reason?: string,
    referenceId?: string,
    referenceType?: StockMovement["referenceType"],
    performedBy?: string,
    customerName?: string,
    customerPhone?: string,
    tenantId?: string,
  ): Promise<StockMovement | null> {
    const product = await this.repository.findById(productId, tenantId);
    if (!product) {
      return null;
    }

    if (quantity <= 0) {
      throw new Error("La quantité doit être positive");
    }

    let newStock = product.stock;

    switch (type) {
      case "entree":
        newStock = product.stock + quantity;
        break;
      case "sortie":
        if (product.stock < quantity) {
          throw new Error(`Stock insuffisant. Il reste ${product.stock} unités.`);
        }
        newStock = product.stock - quantity;
        break;
      case "ajustement":
      case "perte":
        if (quantity > product.stock) {
          throw new Error("La perte ne peut pas dépasser le stock actuel");
        }
        newStock = product.stock - quantity;
        break;
      case "retour":
        newStock = product.stock + quantity;
        break;
      case "transfert":
        newStock = product.stock - quantity;
        break;
      default:
        throw new Error("Type de mouvement invalide");
    }

    const movement: StockMovement = {
      id: `mv_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
      productId,
      productName: product.name,
      type,
      quantity,
      reason,
      referenceId,
      referenceType,
      performedBy,
      createdAt: new Date(),
    };

    const updatedProduct = await this.repository.update(productId, { stock: newStock }, tenantId);
    const savedMovement = await this.repository.addMovement(movement, tenantId);

    if (updatedProduct) {
      await this.checkProductAlert(updatedProduct, customerName, customerPhone, tenantId);
    }

    if (newStock <= 0) {
      this.events.emit(BusinessEvents.PRODUCT_LOW_STOCK, {
        productId,
        productName: product.name,
        stock: newStock,
        level: "rupture",
        customerName,
        customerPhone,
      });
    } else if (newStock <= product.minStock) {
      this.events.emit(BusinessEvents.PRODUCT_LOW_STOCK, {
        productId,
        productName: product.name,
        stock: newStock,
        level: "warning",
        customerName,
        customerPhone,
      });
    }

    return savedMovement;
  }

  async checkProductAlert(
    product: Product,
    customerName?: string,
    customerPhone?: string,
    tenantId?: string,
  ): Promise<StockAlert | null> {
    const alert = getStockAlertMessage(product.name, product.stock, product.minStock, customerName, customerPhone);

    if (alert.level === "info") {
      const existingInfo = await this.repository.getAlerts(true, tenantId);
      const existing = existingInfo.find(
        (a) => a.productId === product.id && a.alertLevel === "info" && !a.acknowledged,
      );
      if (existing) {
        return null;
      }
      return null;
    }

    const alerts = await this.repository.getAlerts(false, tenantId);
    const existing = alerts.find((a) => a.productId === product.id && !a.acknowledged);

    if (existing && existing.alertLevel === alert.level) {
      return null;
    }

    const alertData: Omit<StockAlert, "id" | "createdAt"> = {
      productId: product.id,
      productName: product.name,
      currentStock: product.stock,
      minStock: product.minStock,
      alertLevel: alert.level,
      lastCustomerName: customerName,
      lastCustomerPhone: customerPhone,
      message: alert.message,
      messageNouchi: alert.messageNouchi,
      acknowledged: false,
    };

    const newAlert = await this.repository.createAlert(alertData, tenantId);
    this.events.emit("stock:alert", newAlert);
    return newAlert;
  }

  async acknowledgeAlert(alertId: string, acknowledgedBy: string, tenantId?: string): Promise<StockAlert | null> {
    const alert = await this.repository.acknowledgeAlert(alertId, acknowledgedBy, tenantId);
    if (alert) {
      this.events.emit("stock:acknowledged", alert);
    }
    return alert;
  }

  async getLowStockProducts(tenantId?: string): Promise<Product[]> {
    return this.repository.getLowStock(tenantId);
  }

  async getOutOfStockProducts(tenantId?: string): Promise<Product[]> {
    return this.repository.getOutOfStock(tenantId);
  }

  async getStockValue(tenantId?: string): Promise<number> {
    return this.repository.getStockValue(tenantId);
  }

  async getStockByCategory(tenantId?: string): Promise<Record<string, number>> {
    return this.repository.getStockByCategory(tenantId);
  }

  async getMovements(productId?: string, limit?: number, tenantId?: string): Promise<StockMovement[]> {
    return this.repository.getMovements(productId, limit, tenantId);
  }

  async getAlerts(acknowledged?: boolean, tenantId?: string): Promise<StockAlert[]> {
    return this.repository.getAlerts(acknowledged, tenantId);
  }

  async getSuppliers(tenantId?: string): Promise<Supplier[]> {
    return this.repository.getSuppliers(tenantId);
  }

  async createSupplier(supplierData: Omit<Supplier, "id" | "createdAt" | "updatedAt">, tenantId?: string): Promise<Supplier> {
    const supplier = await this.repository.createSupplier(supplierData, tenantId);
    this.events.emit("supplier:created", supplier);
    return supplier;
  }

  async updateSupplier(id: string, data: Partial<Supplier>, tenantId?: string): Promise<Supplier | null> {
    const supplier = await this.repository.updateSupplier(id, data, tenantId);
    if (supplier) {
      this.events.emit("supplier:updated", supplier);
    }
    return supplier;
  }

  async createPurchaseOrder(
    supplierId: string,
    items: Array<{ productId: string; productName: string; quantity: number; unitCost: number }>,
    notes?: string,
    expectedDate?: Date,
    tenantId?: string,
  ): Promise<PurchaseOrder | null> {
    const suppliers = await this.repository.getSuppliers(tenantId);
    const supplier = suppliers.find(s => s.id === supplierId);
    if (!supplier) {
      return null;
    }

    const subtotal = items.reduce((sum, item) => sum + item.quantity * item.unitCost, 0);
    const tax = Math.round(subtotal * 0.18);
    const total = subtotal + tax;

    const po: Omit<PurchaseOrder, "id" | "createdAt" | "updatedAt"> = {
      supplierId,
      supplierName: supplier.name,
      items: items.map(item => ({
        productId: item.productId,
        productName: item.productName,
        quantity: item.quantity,
        unitCost: item.unitCost,
        total: item.quantity * item.unitCost,
      })),
      subtotal,
      tax,
      shipping: 0,
      total,
      status: "draft",
      expectedDate,
      notes,
    };

    const created = await this.repository.createPurchaseOrder(po, tenantId);
    this.events.emit("purchase_order:created", created);
    return created;
  }

  async sendPurchaseOrderToSupplier(orderId: string, tenantId?: string): Promise<PurchaseOrder | null> {
    const orders = await this.repository.getPurchaseOrders(tenantId);
    const order = orders.find(o => o.id === orderId);
    if (!order || order.status !== "draft") {
      return null;
    }

    const updated = await this.repository.updatePurchaseOrder(orderId, { status: "sent" }, tenantId);
    if (updated) {
      this.events.emit("purchase_order:sent", updated);
    }
    return updated;
  }

  async receivePurchaseOrder(
    orderId: string,
    receivedItems: Array<{ productId: string; quantity: number }>,
    tenantId?: string,
  ): Promise<PurchaseOrder | null> {
    const orders = await this.repository.getPurchaseOrders(tenantId);
    const order = orders.find(o => o.id === orderId);
    if (!order || order.status === "cancelled" || order.status === "received") {
      return null;
    }

    for (const item of receivedItems) {
      const movementType: StockMovement["type"] = "entree";
      const existingMovements = await this.repository.getMovements(item.productId, 50, tenantId);
      const recentReceive = existingMovements.find(m => m.referenceId === orderId && m.type === "entree");
      if (recentReceive) {
        continue;
      }

      await this.recordMovement(
        item.productId,
        movementType,
        item.quantity,
        `Réception commande ${orderId}`,
        orderId,
        "purchase",
        "Système",
        undefined,
        undefined,
        tenantId,
      );
    }

    const allReceived = receivedItems.every(item => {
      const poItem = order.items.find(i => i.productId === item.productId);
      return poItem && item.quantity >= poItem.quantity;
    });

    const updated = await this.repository.updatePurchaseOrder(orderId, {
      status: allReceived ? "received" : "partial",
      receivedDate: new Date(),
    }, tenantId);

    if (updated) {
      this.events.emit("purchase_order:received", updated);
    }
    return updated;
  }

  async getDashboardStats(tenantId?: string): Promise<{
    totalProducts: number;
    lowStockCount: number;
    outOfStockCount: number;
    stockValue: number;
    recentAlerts: StockAlert[];
    recentMovements: StockMovement[];
  }> {
    const [lowStock, outOfStock, stockValue, alerts, movements, allProducts] = await Promise.all([
      this.repository.getLowStock(tenantId),
      this.repository.getOutOfStock(tenantId),
      this.repository.getStockValue(tenantId),
      this.repository.getAlerts(false, tenantId),
      this.repository.getMovements(undefined, 10, tenantId),
      this.repository.findAll(undefined, tenantId),
    ]);

    return {
      totalProducts: allProducts.length,
      lowStockCount: lowStock.length,
      outOfStockCount: outOfStock.length,
      stockValue,
      recentAlerts: alerts.slice(0, 5),
      recentMovements: movements,
    };
  }

  async getProductWithAlerts(productId: string, tenantId?: string): Promise<{ product: Product | null; alerts: StockAlert[] }> {
    const product = await this.repository.findById(productId, tenantId);
    if (!product) {
      return { product: null, alerts: [] };
    }
    const alerts = await this.repository.getAlerts(false, tenantId);
    return {
      product,
      alerts: alerts.filter(a => a.productId === productId),
    };
  }

  async generateRestockSuggestions(tenantId?: string): Promise<Array<{
    productId: string;
    productName: string;
    currentStock: number;
    minStock: number;
    suggestedQuantity: number;
    reason: string;
  }>> {
    const products = await this.repository.findAll({ lowStock: true }, tenantId);
    const suggestions = [];

    for (const product of products) {
      if (product.stock >= product.minStock) {
        continue;
      }

      const suggestedQuantity = Math.max(product.minStock * 2 - product.stock, 1);
      const reason = product.stock <= 0
        ? "Rupture complète - commande pour redémarrer"
        : `Stock bas (${product.stock}/${product.minStock}) - commande pour éviter la rupture`;

      suggestions.push({
        productId: product.id,
        productName: product.name,
        currentStock: product.stock,
        minStock: product.minStock,
        suggestedQuantity,
        reason,
      });
    }

    return suggestions;
  }
}