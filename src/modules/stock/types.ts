import type { Product } from "../../core/types.js";
import { z } from "zod";

export const StockMovementTypeSchema = z.enum([
  "entree",
  "sortie",
  "ajustement",
  "perte",
  "retour",
  "transfert",
]);

export type StockMovementType = z.infer<typeof StockMovementTypeSchema>;

export const StockMovementSchema = z.object({
  id: z.string(),
  productId: z.string(),
  productName: z.string(),
  type: StockMovementTypeSchema,
  quantity: z.number().int(),
  unitCost: z.number().min(0).optional(),
  totalCost: z.number().min(0).optional(),
  reason: z.string().optional(),
  referenceId: z.string().optional(),
  referenceType: z.enum(["order", "purchase", "adjustment", "transfer", "manual"]).optional(),
  performedBy: z.string().optional(),
  notes: z.string().optional(),
  createdAt: z.date().default(() => new Date()),
});

export type StockMovement = z.infer<typeof StockMovementSchema>;

export const StockAlertSchema = z.object({
  id: z.string(),
  productId: z.string(),
  productName: z.string(),
  currentStock: z.number().int().min(0),
  minStock: z.number().int().min(0),
  alertLevel: z.enum(["info", "warning", "critical", "rupture"]),
  lastCustomerName: z.string().optional(),
  lastCustomerPhone: z.string().optional(),
  message: z.string(),
  messageNouchi: z.string().optional(),
  acknowledged: z.boolean().default(false),
  acknowledgedBy: z.string().optional(),
  acknowledgedAt: z.date().optional(),
  createdAt: z.date().default(() => new Date()),
});

export type StockAlert = z.infer<typeof StockAlertSchema>;

export const SupplierSchema = z.object({
  id: z.string(),
  name: z.string(),
  contactName: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().email().optional(),
  address: z.string().optional(),
  city: z.string().optional(),
  paymentTerms: z.string().optional(),
  notes: z.string().optional(),
  isActive: z.boolean().default(true),
  createdAt: z.date().default(() => new Date()),
  updatedAt: z.date().default(() => new Date()),
});

export type Supplier = z.infer<typeof SupplierSchema>;

export const PurchaseOrderSchema = z.object({
  id: z.string(),
  supplierId: z.string(),
  supplierName: z.string(),
  items: z.array(z.object({
    productId: z.string(),
    productName: z.string(),
    quantity: z.number().int().min(1),
    unitCost: z.number().min(0),
    total: z.number().min(0),
  })),
  subtotal: z.number().min(0),
  tax: z.number().min(0).default(0),
  shipping: z.number().min(0).default(0),
  total: z.number().min(0),
  status: z.enum(["draft", "sent", "confirmed", "partial", "received", "cancelled"]).default("draft"),
  expectedDate: z.date().optional(),
  receivedDate: z.date().optional(),
  notes: z.string().optional(),
  createdAt: z.date().default(() => new Date()),
  updatedAt: z.date().default(() => new Date()),
});

export type PurchaseOrder = z.infer<typeof PurchaseOrderSchema>;

export const StockFiltersSchema = z.object({
  category: z.string().optional(),
  lowStock: z.boolean().optional(),
  outOfStock: z.boolean().optional(),
  search: z.string().optional(),
  supplierId: z.string().optional(),
});

export type StockFilters = z.infer<typeof StockFiltersSchema>;

export interface StockRepository {
  create(product: Omit<Product, "id" | "createdAt" | "updatedAt">, tenantId?: string): Promise<Product>;
  findById(id: string, tenantId?: string): Promise<Product | null>;
  findAll(filters?: StockFilters, tenantId?: string): Promise<Product[]>;
  update(id: string, data: Partial<Product>, tenantId?: string): Promise<Product | null>;
  delete(id: string, tenantId?: string): Promise<boolean>;
  getLowStock(tenantId?: string): Promise<Product[]>;
  getOutOfStock(tenantId?: string): Promise<Product[]>;
  getStockValue(tenantId?: string): Promise<number>;
  getStockByCategory(tenantId?: string): Promise<Record<string, number>>;
  getMovements(productId?: string, limit?: number, tenantId?: string): Promise<StockMovement[]>;
  addMovement(movement: Omit<StockMovement, "id" | "createdAt">, tenantId?: string): Promise<StockMovement>;
  getAlerts(acknowledged?: boolean, tenantId?: string): Promise<StockAlert[]>;
  createAlert(alert: Omit<StockAlert, "id" | "createdAt">, tenantId?: string): Promise<StockAlert>;
  acknowledgeAlert(id: string, acknowledgedBy: string, tenantId?: string): Promise<StockAlert | null>;
  getSuppliers(tenantId?: string): Promise<Supplier[]>;
  createSupplier(supplier: Omit<Supplier, "id" | "createdAt" | "updatedAt">, tenantId?: string): Promise<Supplier>;
  updateSupplier(id: string, data: Partial<Supplier>, tenantId?: string): Promise<Supplier | null>;
  deleteSupplier(id: string, tenantId?: string): Promise<boolean>;
  getPurchaseOrders(tenantId?: string): Promise<PurchaseOrder[]>;
  createPurchaseOrder(po: Omit<PurchaseOrder, "id" | "createdAt" | "updatedAt">, tenantId?: string): Promise<PurchaseOrder>;
  updatePurchaseOrder(id: string, data: Partial<PurchaseOrder>, tenantId?: string): Promise<PurchaseOrder | null>;
  receivePurchaseOrder(id: string, receivedItems: Array<{ productId: string; quantity: number }>, tenantId?: string): Promise<PurchaseOrder | null>;
  getAlertsByProduct(productId: string, tenantId?: string): Promise<StockAlert[]>;
}

