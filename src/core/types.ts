import { z } from "zod";
import type {
  StockMovement,
  StockAlert,
  Supplier,
  PurchaseOrder,
} from "../modules/stock/types.js";

export const BusinessTypeSchema = z.enum([
  "boutique_physique",
  "ecommerce",
  "marche",
  "food_truck",
  "salon_coiffure",
  "garage",
  "restaurant",
  "service",
  "autre",
]);

export type BusinessType = z.infer<typeof BusinessTypeSchema>;

export const CurrencySchema = z.enum(["FCFA", "EUR", "USD"]);
export type Currency = z.infer<typeof CurrencySchema>;

export const PaymentMethodSchema = z.enum([
  "cash",
  "mobile_money_orange",
  "mobile_money_moov",
  "mobile_money_wave",
  "mobile_money_mtn",
  "card",
  "bank_transfer",
  "credit",
  "other",
]);

export type PaymentMethod = z.infer<typeof PaymentMethodSchema>;

export const ProductSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string().optional(),
  category: z.string(),
  purchasePrice: z.number().min(0),
  salePrice: z.number().min(0),
  stock: z.number().int().min(0),
  minStock: z.number().int().min(0).default(5),
  unit: z.string().default("pièce"),
  barcode: z.string().optional(),
  tags: z.array(z.string()).default([]),
  isService: z.boolean().default(false),
  createdAt: z.date().default(() => new Date()),
  updatedAt: z.date().default(() => new Date()),
});

export type Product = z.infer<typeof ProductSchema>;

export const CustomerSchema = z.object({
  id: z.string(),
  name: z.string(),
  phone: z.string().optional(),
  email: z.string().email().optional(),
  address: z.string().optional(),
  city: z.string().optional(),
  totalSpent: z.number().default(0),
  ordersCount: z.number().int().default(0),
  lastOrderAt: z.date().optional(),
  tags: z.array(z.string()).default([]),
  notes: z.string().optional(),
  createdAt: z.date().default(() => new Date()),
});

export type Customer = z.infer<typeof CustomerSchema>;

export const OrderItemSchema = z.object({
  productId: z.string(),
  productName: z.string(),
  quantity: z.number().int().min(1),
  unitPrice: z.number().min(0),
  total: z.number().min(0),
});

export type OrderItem = z.infer<typeof OrderItemSchema>;

export const OrderSchema = z.object({
  id: z.string(),
  customerId: z.string().optional(),
  customerName: z.string().optional(),
  items: z.array(OrderItemSchema),
  subtotal: z.number().min(0),
  discount: z.number().min(0).default(0),
  tax: z.number().min(0).default(0),
  shipping: z.number().min(0).default(0),
  total: z.number().min(0),
  paymentMethod: PaymentMethodSchema,
  paymentStatus: z.enum(["pending", "partial", "paid", "refunded"]).default("pending"),
  status: z.enum(["draft", "confirmed", "preparing", "ready", "delivered", "cancelled"]).default("draft"),
  notes: z.string().optional(),
  createdAt: z.date().default(() => new Date()),
  updatedAt: z.date().default(() => new Date()),
  deliveredAt: z.date().optional(),
});

export type Order = z.infer<typeof OrderSchema>;

export const ExpenseSchema = z.object({
  id: z.string(),
  category: z.string(),
  description: z.string(),
  amount: z.number().min(0),
  paymentMethod: PaymentMethodSchema,
  date: z.date().default(() => new Date()),
  receipt: z.string().optional(),
  isRecurring: z.boolean().default(false),
  recurringPeriod: z.enum(["daily", "weekly", "monthly", "yearly"]).optional(),
});

export type Expense = z.infer<typeof ExpenseSchema>;

export const CashFlowEntrySchema = z.object({
  id: z.string(),
  type: z.enum(["income", "expense"]),
  amount: z.number().min(0),
  category: z.string(),
  description: z.string(),
  referenceId: z.string().optional(),
  referenceType: z.enum(["order", "expense", "manual"]).optional(),
  date: z.date().default(() => new Date()),
  paymentMethod: PaymentMethodSchema,
});

export type CashFlowEntry = z.infer<typeof CashFlowEntrySchema>;

export const BusinessConfigSchema = z.object({
  id: z.string(),
  name: z.string(),
  type: BusinessTypeSchema,
  currency: CurrencySchema.default("FCFA"),
  taxRate: z.number().min(0).max(1).default(0.18),
  address: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().email().optional(),
  whatsappNumber: z.string().optional(),
  invoicePrefix: z.string().default("FAC"),
  quotePrefix: z.string().default("DEV"),
  orderPrefix: z.string().default("CMD"),
  lowStockAlert: z.boolean().default(true),
  autoBackup: z.boolean().default(true),
  language: z.string().default("fr-CI"),
  timezone: z.string().default("Africa/Abidjan"),
  createdAt: z.date().default(() => new Date()),
  updatedAt: z.date().default(() => new Date()),
});

export type BusinessConfig = z.infer<typeof BusinessConfigSchema>;

export const PluginSchema = z.object({
  name: z.string(),
  version: z.string(),
  description: z.string(),
  author: z.string().optional(),
  dependencies: z.array(z.string()).default([]),
  config: z.record(z.unknown()).default({}),
});

export type Plugin = z.infer<typeof PluginSchema>;

import type { EventEmitter } from "./events.js";

export interface ModuleContext {
  config: BusinessConfig;
  db: Database;
  events: EventEmitter;
  logger: Logger;
  tenantId?: string;
}

export interface Database {
  products: ProductRepository;
  customers: CustomerRepository;
  orders: OrderRepository;
  expenses: ExpenseRepository;
  cashFlow: CashFlowRepository;
  config: ConfigRepository;
}

export interface ProductRepository {
  create(product: Omit<Product, "id" | "createdAt" | "updatedAt">, tenantId?: string): Promise<Product>;
  findById(id: string, tenantId?: string): Promise<Product | null>;
  findAll(filters?: ProductFilters, tenantId?: string): Promise<Product[]>;
  update(id: string, data: Partial<Product>, tenantId?: string): Promise<Product | null>;
  delete(id: string, tenantId?: string): Promise<boolean>;
  getLowStock(tenantId?: string): Promise<Product[]>;
  getStockValue(tenantId?: string): Promise<number>;
  updateProduct(id: string, data: Partial<Product>, tenantId?: string): Promise<Product | null>;
  deleteProduct(id: string, tenantId?: string): Promise<boolean>;
  getMovements(productId?: string, limit?: number, tenantId?: string): Promise<StockMovement[]>;
  addMovement(movement: Omit<StockMovement, "id" | "createdAt">, tenantId?: string): Promise<StockMovement>;
  getAlerts(acknowledged?: boolean, tenantId?: string): Promise<StockAlert[]>;
  getAlertsByProduct(productId: string, tenantId?: string): Promise<StockAlert[]>;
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
}

export interface ProductFilters {
  category?: string;
  lowStock?: boolean;
  isService?: boolean;
  search?: string;
  supplierId?: string;
}

export interface CustomerRepository {
  create(customer: Omit<Customer, "id" | "createdAt">, tenantId?: string): Promise<Customer>;
  findById(id: string, tenantId?: string): Promise<Customer | null>;
  findAll(filters?: CustomerFilters, tenantId?: string): Promise<Customer[]>;
  update(id: string, data: Partial<Customer>, tenantId?: string): Promise<Customer | null>;
  delete(id: string, tenantId?: string): Promise<boolean>;
  getTopCustomers(limit?: number, tenantId?: string): Promise<Customer[]>;
}

export interface CustomerFilters {
  city?: string;
  hasOrders?: boolean;
  tags?: string[];
  search?: string;
}

export interface OrderRepository {
  create(order: Omit<Order, "id" | "createdAt" | "updatedAt">, tenantId?: string): Promise<Order>;
  findById(id: string, tenantId?: string): Promise<Order | null>;
  findAll(filters?: OrderFilters, tenantId?: string): Promise<Order[]>;
  update(id: string, data: Partial<Order>, tenantId?: string): Promise<Order | null>;
  delete(id: string, tenantId?: string): Promise<boolean>;
  getByDateRange(start: Date, end: Date, tenantId?: string): Promise<Order[]>;
  getDailySales(date: Date, tenantId?: string): Promise<number>;
  getMonthlySales(year: number, month: number, tenantId?: string): Promise<number>;
}

export interface OrderFilters {
  status?: Order["status"];
  paymentStatus?: Order["paymentStatus"];
  customerId?: string;
  customerName?: string;
  dateFrom?: Date;
  dateTo?: Date;
}

export interface ExpenseRepository {
  create(expense: Omit<Expense, "id">, tenantId?: string): Promise<Expense>;
  findById(id: string, tenantId?: string): Promise<Expense | null>;
  findAll(filters?: ExpenseFilters, tenantId?: string): Promise<Expense[]>;
  update(id: string, data: Partial<Expense>, tenantId?: string): Promise<Expense | null>;
  delete(id: string, tenantId?: string): Promise<boolean>;
  getByCategory(category: string, tenantId?: string): Promise<Expense[]>;
  getTotalByPeriod(start: Date, end: Date, tenantId?: string): Promise<number>;
}

export interface ExpenseFilters {
  category?: string;
  dateFrom?: Date;
  dateTo?: Date;
  isRecurring?: boolean;
}

export interface CashFlowRepository {
  create(entry: Omit<CashFlowEntry, "id">, tenantId?: string): Promise<CashFlowEntry>;
  findAll(filters?: CashFlowFilters, tenantId?: string): Promise<CashFlowEntry[]>;
  getBalance(tenantId?: string): Promise<number>;
  getBalanceByPeriod(start: Date, end: Date, tenantId?: string): Promise<{ income: number; expense: number; balance: number }>;
  getDailyCashFlow(date: Date, tenantId?: string): Promise<CashFlowEntry[]>;
}

export interface CashFlowFilters {
  type?: CashFlowEntry["type"];
  category?: string;
  dateFrom?: Date;
  dateTo?: Date;
  paymentMethod?: PaymentMethod;
}

export interface ConfigRepository {
  get(tenantId?: string): Promise<BusinessConfig | null>;
  set(config: Partial<BusinessConfig>, tenantId?: string): Promise<BusinessConfig>;
}

export interface Logger {
  info(message: string, meta?: Record<string, unknown>): void;
  warn(message: string, meta?: Record<string, unknown>): void;
  error(message: string, meta?: Record<string, unknown>): void;
  debug(message: string, meta?: Record<string, unknown>): void;
}

export interface Module {
  name: string;
  version: string;
  init(context: ModuleContext): Promise<void>;
  destroy?(): Promise<void>;
  getDailySummary?(date: Date): Promise<{ orders: number; revenue: number; averageTicket: number }>;
}

export interface Adapter {
  name: string;
  version: string;
  init(config: Record<string, unknown>): Promise<void>;
  send(message: OutgoingMessage): Promise<SendResult>;
  receive?(handler: (message: IncomingMessage) => Promise<void>): Promise<void>;
  destroy?(): Promise<void>;
}

export interface OutgoingMessage {
  to: string;
  type: "text" | "image" | "document" | "template";
  content: string | Buffer;
  metadata?: Record<string, unknown>;
}

export interface IncomingMessage {
  from: string;
  type: "text" | "image" | "document" | "location" | "contact";
  content: string | Buffer;
  timestamp: Date;
  metadata?: Record<string, unknown>;
}

export interface SendResult {
  success: boolean;
  messageId?: string;
  error?: string;
}