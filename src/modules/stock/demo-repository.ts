import type {
  StockRepository,
  StockFilters,
  StockMovement,
  StockAlert,
  Supplier,
  PurchaseOrder,
} from "./types.js";
import type { Product } from "../../core/types.js";

function generateId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
}

function tenantOf(tenantId?: string): string {
  return tenantId ?? "default";
}

function productKey(tenantId: string, id: string): string {
  return `${tenantId}::${id}`;
}

export class DemoStockRepository implements StockRepository {
  private products: Map<string, Product> = new Map();
  private movements: StockMovement[] = [];
  private alerts: StockAlert[] = [];
  private suppliers: Supplier[] = [];
  private purchaseOrders: PurchaseOrder[] = [];

  constructor(seedData?: {
    products?: Product[];
    suppliers?: Supplier[];
    purchaseOrders?: PurchaseOrder[];
  }) {
    const defaultTenant = tenantOf();

    if (seedData?.products) {
      for (const p of seedData.products) {
        (p as any).tenantId = defaultTenant;
        this.products.set(productKey(defaultTenant, p.id), p);
      }
    }
    if (seedData?.suppliers) {
      for (const s of seedData.suppliers) {
        (s as any).tenantId = defaultTenant;
        this.suppliers.push(s);
      }
    }
    if (seedData?.purchaseOrders) {
      for (const po of seedData.purchaseOrders) {
        (po as any).tenantId = defaultTenant;
        this.purchaseOrders.push(po);
      }
    }

    if (this.products.size === 0) {
      this.seedDemoData();
    }
  }

  private seedDemoData(): void {
    const defaultTenant = tenantOf();

    const demoSuppliers: Supplier[] = [
      {
        id: "sup_kariete",
        name: "Karité & Miel Co.",
        contactName: "Koffi A.",
        phone: "+225 07 00 00 001",
        city: "Abidjan",
        paymentTerms: "30 jours",
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: "sup_cosmetique",
        name: "Cosmetiques CI S.A.",
        contactName: "Traoré M.",
        phone: "+225 07 00 00 002",
        city: "Yamoussoukro",
        paymentTerms: "À la livraison",
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ];
    for (const s of demoSuppliers) {
      (s as any).tenantId = defaultTenant;
    }
    this.suppliers = demoSuppliers;

    const demoProducts: Product[] = [
      {
        id: "prod_karite_savon",
        name: "Savon Surgras Karité & Miel",
        description: "Savon artisanal au karité et miel",
        category: "Hygiène",
        purchasePrice: 1200,
        salePrice: 2500,
        stock: 45,
        minStock: 20,
        unit: "pièce",
        isService: false,
        tags: ["naturel", "artisanal"],
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: "prod_creme_karite",
        name: "Crème Corps Relipidante Karité & Vitamine E",
        description: "Crème nourrissante pour le corps",
        category: "Soin Corps",
        purchasePrice: 3800,
        salePrice: 5500,
        stock: 8,
        minStock: 15,
        unit: "pièce",
        isService: false,
        tags: ["nourrissant", "vitamine E"],
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: "prod_serum_niacinamide",
        name: "Sérum Unifiant Niacinamide 5% + Zinc",
        description: "Sérum anti-taches et unifiant",
        category: "Soin Visage",
        purchasePrice: 8500,
        salePrice: 12000,
        stock: 0,
        minStock: 10,
        unit: "pièce",
        isService: false,
        tags: ["anti-taches", "niacinamide"],
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: "prod_ecran_solair",
        name: "Écran Solaire Minéral SPF50+",
        description: "Protection solaire minérale",
        category: "Protection",
        purchasePrice: 9500,
        salePrice: 15000,
        stock: 25,
        minStock: 12,
        unit: "pièce",
        isService: false,
        tags: ["solaire", "minéral"],
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: "prod_baume_levres",
        name: "Baume Lèvres Réparateur Karité & Miel",
        description: "Baume nourrissant pour les lèvres",
        category: "Soin Lèvres",
        purchasePrice: 1800,
        salePrice: 3500,
        stock: 60,
        minStock: 25,
        unit: "pièce",
        isService: false,
        tags: ["nourrissant", "lèvres"],
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: "prod_gel_nettoyant",
        name: "Gel Nettoyant Doux Surfactants Végétaux",
        description: "Gel nettoyant doux pour le visage",
        category: "Soin Visage",
        purchasePrice: 2200,
        salePrice: 3800,
        stock: 15,
        minStock: 20,
        unit: "pièce",
        isService: false,
        tags: ["douceur", "végétal"],
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ];

    for (const p of demoProducts) {
      (p as any).tenantId = defaultTenant;
      this.products.set(productKey(defaultTenant, p.id), p);
    }
  }

  async create(product: Omit<Product, "id" | "createdAt" | "updatedAt">, tenantId?: string): Promise<Product> {
    const t = tenantOf(tenantId);
    const newProduct: Product = {
      ...product,
      id: generateId("prod"),
      createdAt: new Date(),
      updatedAt: new Date(),
    } as Product;
    (newProduct as any).tenantId = t;
    this.products.set(productKey(t, newProduct.id), newProduct);
    return newProduct;
  }

  async findById(id: string, tenantId?: string): Promise<Product | null> {
    return (this.products.get(productKey(tenantOf(tenantId), id)) ?? null) || null;
  }

  async updateProduct(id: string, data: Partial<Product>, tenantId?: string): Promise<Product | null> {
    const key = productKey(tenantOf(tenantId), id);
    const existing = this.products.get(key);
    if (!existing) {
      return null;
    }
    const updated: Product = {
      ...existing,
      ...data,
      id: existing.id,
      createdAt: existing.createdAt,
      updatedAt: new Date(),
    } as Product;
    (updated as any).tenantId = tenantOf(tenantId);
    this.products.set(key, updated);
    return updated;
  }

  async findAll(filters?: StockFilters, tenantId?: string): Promise<Product[]> {
    const t = tenantOf(tenantId);
    const prefix = `${t}::`;
    let results = Array.from(this.products.entries())
      .filter(([key]) => key.startsWith(prefix))
      .map(([, p]) => p);

    if (filters?.category) {
      results = results.filter(p => p.category === filters.category);
    }
    if (filters?.lowStock) {
      results = results.filter(p => p.stock > 0 && p.stock <= p.minStock);
    }
    if (filters?.outOfStock) {
      results = results.filter(p => p.stock <= 0);
    }
    if (filters?.search) {
      const search = filters.search.toLowerCase();
      results = results.filter(
        p =>
          p.name.toLowerCase().includes(search) ||
          (p.description ?? "").toLowerCase().includes(search) ||
          p.category.toLowerCase().includes(search),
      );
    }
    if (filters?.supplierId) {
      results = results.filter(p => p.tags?.includes(filters.supplierId!));
    }

    return results.sort((a, b) => a.name.localeCompare(b.name));
  }

  async update(id: string, data: Partial<Product>, tenantId?: string): Promise<Product | null> {
    return this.updateProduct(id, data, tenantId);
  }

  async delete(id: string, tenantId?: string): Promise<boolean> {
    return this.products.delete(productKey(tenantOf(tenantId), id));
  }

  async deleteProduct(id: string, tenantId?: string): Promise<boolean> {
    return this.products.delete(productKey(tenantOf(tenantId), id));
  }

  async getLowStock(tenantId?: string): Promise<Product[]> {
    const t = tenantOf(tenantId);
    const prefix = `${t}::`;
    return Array.from(this.products.entries())
      .filter(([key]) => key.startsWith(prefix))
      .map(([, p]) => p)
      .filter(p => p.stock > 0 && p.stock <= p.minStock);
  }

  async getOutOfStock(tenantId?: string): Promise<Product[]> {
    const t = tenantOf(tenantId);
    const prefix = `${t}::`;
    return Array.from(this.products.entries())
      .filter(([key]) => key.startsWith(prefix))
      .map(([, p]) => p)
      .filter(p => p.stock <= 0);
  }

  async getStockValue(tenantId?: string): Promise<number> {
    const t = tenantOf(tenantId);
    const prefix = `${t}::`;
    return Array.from(this.products.entries())
      .filter(([key]) => key.startsWith(prefix))
      .map(([, p]) => p)
      .reduce((sum, p) => sum + p.stock * p.purchasePrice, 0);
  }

  async getStockByCategory(tenantId?: string): Promise<Record<string, number>> {
    const t = tenantOf(tenantId);
    const prefix = `${t}::`;
    const result: Record<string, number> = {};
    for (const [key, p] of this.products.entries()) {
      if (!key.startsWith(prefix)) continue;
      result[p.category] = (result[p.category] ?? 0) + p.stock * p.purchasePrice;
    }
    return result;
  }

  async getMovements(productId?: string, limit?: number, tenantId?: string): Promise<StockMovement[]> {
    const t = tenantOf(tenantId);
    let results = this.movements.filter(m => (m as any).tenantId === t);
    if (productId) {
      results = results.filter(m => m.productId === productId);
    }

    results.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

    return limit ? results.slice(0, limit) : results;
  }

  async addMovement(movement: Omit<StockMovement, "id" | "createdAt">, tenantId?: string): Promise<StockMovement> {
    const t = tenantOf(tenantId);
    const newMovement: StockMovement = {
      ...movement,
      id: generateId("mv"),
      createdAt: new Date(),
    } as StockMovement;
    (newMovement as any).tenantId = t;
    this.movements.push(newMovement);
    return newMovement;
  }

  async getAlerts(acknowledged?: boolean, tenantId?: string): Promise<StockAlert[]> {
    const t = tenantOf(tenantId);
    return this.alerts
      .filter(a => (a as any).tenantId === t)
      .filter(a => acknowledged === undefined || a.acknowledged === acknowledged)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  async getAlertsByProduct(productId: string, tenantId?: string): Promise<StockAlert[]> {
    const t = tenantOf(tenantId);
    return this.alerts
      .filter(a => (a as any).tenantId === t)
      .filter(a => a.productId === productId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  async createAlert(alert: Omit<StockAlert, "id" | "createdAt">, tenantId?: string): Promise<StockAlert> {
    const t = tenantOf(tenantId);
    const newAlert: StockAlert = {
      ...alert,
      id: generateId("alert"),
      createdAt: new Date(),
    } as StockAlert;
    (newAlert as any).tenantId = t;
    this.alerts.push(newAlert);
    return newAlert;
  }

  async acknowledgeAlert(id: string, acknowledgedBy: string, tenantId?: string): Promise<StockAlert | null> {
    const t = tenantOf(tenantId);
    const alert = this.alerts.find(a => a.id === id && (a as any).tenantId === t);
    if (!alert) {
      return null;
    }
    alert.acknowledged = true;
    alert.acknowledgedBy = acknowledgedBy;
    alert.acknowledgedAt = new Date();
    return alert;
  }

  async getSuppliers(tenantId?: string): Promise<Supplier[]> {
    const t = tenantOf(tenantId);
    return this.suppliers.filter(s => (s as any).tenantId === t && s.isActive);
  }

  async createSupplier(supplier: Omit<Supplier, "id" | "createdAt" | "updatedAt">, tenantId?: string): Promise<Supplier> {
    const t = tenantOf(tenantId);
    const newSupplier: Supplier = {
      ...supplier,
      id: generateId("sup"),
      createdAt: new Date(),
      updatedAt: new Date(),
    } as Supplier;
    (newSupplier as any).tenantId = t;
    this.suppliers.push(newSupplier);
    return newSupplier;
  }

  async updateSupplier(id: string, data: Partial<Supplier>, tenantId?: string): Promise<Supplier | null> {
    const t = tenantOf(tenantId);
    const existing = this.suppliers.find(s => s.id === id && (s as any).tenantId === t);
    if (!existing) {
      return null;
    }
    const updated: Supplier = {
      ...existing,
      ...data,
      id: existing.id,
      createdAt: existing.createdAt,
      updatedAt: new Date(),
    } as Supplier;
    (updated as any).tenantId = t;
    const index = this.suppliers.findIndex(s => s.id === id);
    this.suppliers[index] = updated;
    return updated;
  }

  async deleteSupplier(id: string, tenantId?: string): Promise<boolean> {
    const t = tenantOf(tenantId);
    const index = this.suppliers.findIndex(s => s.id === id && (s as any).tenantId === t);
    if (index === -1) {
      return false;
    }
    this.suppliers[index].isActive = false;
    return true;
  }

  async getPurchaseOrders(tenantId?: string): Promise<PurchaseOrder[]> {
    const t = tenantOf(tenantId);
    return this.purchaseOrders
      .filter(po => (po as any).tenantId === t)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  async createPurchaseOrder(
    po: Omit<PurchaseOrder, "id" | "createdAt" | "updatedAt">,
    tenantId?: string,
  ): Promise<PurchaseOrder> {
    const t = tenantOf(tenantId);
    const newPO: PurchaseOrder = {
      ...po,
      id: generateId("po"),
      createdAt: new Date(),
      updatedAt: new Date(),
    } as PurchaseOrder;
    (newPO as any).tenantId = t;
    this.purchaseOrders.push(newPO);
    return newPO;
  }

  async updatePurchaseOrder(id: string, data: Partial<PurchaseOrder>, tenantId?: string): Promise<PurchaseOrder | null> {
    const t = tenantOf(tenantId);
    const existing = this.purchaseOrders.find(po => po.id === id && (po as any).tenantId === t);
    if (!existing) {
      return null;
    }
    const updated: PurchaseOrder = {
      ...existing,
      ...data,
      id: existing.id,
      createdAt: existing.createdAt,
      updatedAt: new Date(),
    } as PurchaseOrder;
    (updated as any).tenantId = t;
    const index = this.purchaseOrders.findIndex(po => po.id === id);
    this.purchaseOrders[index] = updated;
    return updated;
  }

  async receivePurchaseOrder(
    id: string,
    receivedItems: Array<{ productId: string; quantity: number }>,
    tenantId?: string,
  ): Promise<PurchaseOrder | null> {
    const t = tenantOf(tenantId);
    const order = this.purchaseOrders.find(po => po.id === id && (po as any).tenantId === t);
    if (!order || order.status === "cancelled" || order.status === "received") {
      return null;
    }

    for (const item of receivedItems) {
      const product = this.products.get(productKey(t, item.productId));
      if (product) {
        product.stock += item.quantity;
        product.updatedAt = new Date();
      }
    }

    const allReceived = receivedItems.every(item => {
      const poItem = order.items.find(i => i.productId === item.productId);
      return poItem && item.quantity >= poItem.quantity;
    });

    order.status = allReceived ? "received" : "partial";
    order.receivedDate = new Date();
    order.updatedAt = new Date();

    return order;
  }
}
