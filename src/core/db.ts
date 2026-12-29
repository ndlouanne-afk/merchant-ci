import initSqlJs from "sql.js";
import type {
  BusinessConfig, ConfigRepository, Customer, CustomerFilters, CustomerRepository,
  Expense, ExpenseFilters, ExpenseRepository, Order, OrderFilters, OrderRepository,
  Product, ProductFilters, ProductRepository, CashFlowEntry, CashFlowFilters,
  CashFlowRepository
} from "./types.js";
import type { StockMovement, StockAlert, Supplier, PurchaseOrder } from "../modules/stock/types.js";
import { randomUUID } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { promises as fsPromises } from "node:fs";
import path from "node:path";

type SqlJsDatabase = import("sql.js").SqlJsDatabase;

const WASM_DIR = path.join(process.cwd(), "node_modules", "sql.js", "dist");

let sqlModule: Awaited<ReturnType<typeof initSqlJs>> | null = null;

async function loadSqlModule(): Promise<Awaited<ReturnType<typeof initSqlJs>>> {
  if (sqlModule) return sqlModule;
  sqlModule = await initSqlJs({
    locateFile: (file: string) => `file:///${path.join(WASM_DIR, file)}`,
  });
  return sqlModule;
}

const DEFAULT_TENANT_ID = "default";

export class SQLiteDatabase {
  private db: SqlJsDatabase | null = null;
  private readonly filePath: string;
  private initializing: Promise<void> | null = null;

  constructor(filePath: string = "merchant.db") {
    this.filePath = filePath === ":memory:" ? ":memory:" : path.resolve(filePath);
    const dir = path.dirname(this.filePath);
    if (!existsSync(dir)) {
      mkdirSync(dir, { recursive: true });
    }
  }

  private async ensureInitialized(): Promise<void> {
    if (this.db) return;
    if (this.initializing) return this.initializing;
    this.initializing = (async () => {
      const SQL = await loadSqlModule();
      let buffer: Uint8Array | undefined;
      if (existsSync(this.filePath)) {
        buffer = new Uint8Array(readFileSync(this.filePath));
      }
      this.db = new SQL.Database(buffer);
      this.db.exec("PRAGMA foreign_keys = ON");
      await this.migrateTables();
      this.createTables();
    })();
    return this.initializing;
  }

  private async persist(): Promise<boolean> {
    if (!this.db) return false;
    if (this.filePath === ":memory:") return true;
    try {
      const data = Buffer.from(this.db.export());
      writeFileSync(this.filePath, data);
      // Vérifier que le fichier a été écrit avec succès
      await fsPromises.access(this.filePath);
      return true;
    } catch (err) {
      return false;
    }
  }

  private execRows(sql: string, params: unknown[] = []): Record<string, unknown>[] {
    const [result] = this.db!.exec(sql, params);
    if (!result) return [];
    return result.values.map((values) => {
      const row: Record<string, unknown> = {};
      result.columns.forEach((column, index) => { row[column] = values[index]; });
      return row;
    });
  }

  private execRow(sql: string, params: unknown[] = []): Record<string, unknown> | undefined {
    return this.execRows(sql, params)[0];
  }

  private createTables(): void {
    const db = this.db!;
    db.exec(`
      CREATE TABLE IF NOT EXISTS products (
        id TEXT PRIMARY KEY,
        tenant_id TEXT NOT NULL DEFAULT 'default',
        name TEXT NOT NULL,
        description TEXT,
        category TEXT NOT NULL,
        purchase_price REAL NOT NULL,
        sale_price REAL NOT NULL,
        stock INTEGER NOT NULL,
        min_stock INTEGER NOT NULL DEFAULT 5,
        unit TEXT NOT NULL DEFAULT 'pièce',
        barcode TEXT,
        tags TEXT NOT NULL DEFAULT '[]',
        is_service INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_products_tenant ON products(tenant_id);
      CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);
      CREATE INDEX IF NOT EXISTS idx_products_stock ON products(stock);

      CREATE TABLE IF NOT EXISTS stock_movements (
        id TEXT PRIMARY KEY,
        tenant_id TEXT NOT NULL DEFAULT 'default',
        product_id TEXT REFERENCES products(id) ON DELETE CASCADE,
        type TEXT NOT NULL,
        quantity INTEGER NOT NULL,
        unit_cost REAL,
        total_cost REAL,
        reason TEXT,
        reference_id TEXT,
        reference_type TEXT,
        performed_by TEXT,
        notes TEXT,
        created_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_movements_tenant ON stock_movements(tenant_id);
      CREATE INDEX IF NOT EXISTS idx_movements_product ON stock_movements(product_id);
      CREATE INDEX IF NOT EXISTS idx_movements_date ON stock_movements(created_at);

      CREATE TABLE IF NOT EXISTS stock_alerts (
        id TEXT PRIMARY KEY,
        tenant_id TEXT NOT NULL DEFAULT 'default',
        product_id TEXT REFERENCES products(id) ON DELETE CASCADE,
        alert_level TEXT NOT NULL,
        last_customer_name TEXT,
        last_customer_phone TEXT,
        message TEXT NOT NULL,
        message_nouchi TEXT,
        acknowledged INTEGER NOT NULL DEFAULT 0,
        acknowledged_by TEXT,
        acknowledged_at TEXT,
        created_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_alerts_tenant ON stock_alerts(tenant_id);
      CREATE INDEX IF NOT EXISTS idx_alerts_product ON stock_alerts(product_id);

      CREATE TABLE IF NOT EXISTS suppliers (
        id TEXT PRIMARY KEY,
        tenant_id TEXT NOT NULL DEFAULT 'default',
        name TEXT NOT NULL,
        contact_name TEXT,
        phone TEXT,
        email TEXT,
        address TEXT,
        city TEXT,
        payment_terms TEXT,
        notes TEXT,
        is_active INTEGER NOT NULL DEFAULT 1,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_suppliers_tenant ON suppliers(tenant_id);
      CREATE INDEX IF NOT EXISTS idx_suppliers_name ON suppliers(name);

      CREATE TABLE IF NOT EXISTS purchase_orders (
        id TEXT PRIMARY KEY,
        tenant_id TEXT NOT NULL DEFAULT 'default',
        supplier_id TEXT REFERENCES suppliers(id),
        supplier_name TEXT NOT NULL,
        items TEXT NOT NULL,
        subtotal REAL NOT NULL,
        tax REAL NOT NULL DEFAULT 0,
        shipping REAL NOT NULL DEFAULT 0,
        total REAL NOT NULL,
        status TEXT NOT NULL DEFAULT 'draft',
        expected_date TEXT,
        received_date TEXT,
        notes TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_purchase_orders_tenant ON purchase_orders(tenant_id);
      CREATE INDEX IF NOT EXISTS idx_purchase_orders_supplier ON purchase_orders(supplier_id);
      CREATE INDEX IF NOT EXISTS idx_purchase_orders_status ON purchase_orders(status);

      CREATE TABLE IF NOT EXISTS customers (
        id TEXT PRIMARY KEY,
        tenant_id TEXT NOT NULL DEFAULT 'default',
        name TEXT NOT NULL,
        phone TEXT,
        email TEXT,
        address TEXT,
        city TEXT,
        total_spent REAL NOT NULL DEFAULT 0,
        orders_count INTEGER NOT NULL DEFAULT 0,
        last_order_at TEXT,
        tags TEXT NOT NULL DEFAULT '[]',
        notes TEXT,
        created_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_customers_tenant ON customers(tenant_id);
      CREATE INDEX IF NOT EXISTS idx_customers_city ON customers(city);

      CREATE TABLE IF NOT EXISTS orders (
        id TEXT PRIMARY KEY,
        tenant_id TEXT NOT NULL DEFAULT 'default',
        customer_id TEXT REFERENCES customers(id),
        customer_name TEXT,
        items TEXT NOT NULL,
        subtotal REAL NOT NULL,
        discount REAL NOT NULL DEFAULT 0,
        tax REAL NOT NULL DEFAULT 0,
        shipping REAL NOT NULL DEFAULT 0,
        total REAL NOT NULL,
        payment_method TEXT NOT NULL,
        payment_status TEXT NOT NULL DEFAULT 'pending',
        status TEXT NOT NULL DEFAULT 'draft',
        notes TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        delivered_at TEXT
      );

      CREATE INDEX IF NOT EXISTS idx_orders_tenant ON orders(tenant_id);
      CREATE INDEX IF NOT EXISTS idx_orders_date ON orders(created_at);
      CREATE INDEX IF NOT EXISTS idx_orders_customer ON orders(customer_id);
      CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);

      CREATE TABLE IF NOT EXISTS expenses (
        id TEXT PRIMARY KEY,
        tenant_id TEXT NOT NULL DEFAULT 'default',
        category TEXT NOT NULL,
        description TEXT NOT NULL,
        amount REAL NOT NULL,
        payment_method TEXT NOT NULL,
        date TEXT NOT NULL,
        receipt TEXT,
        is_recurring INTEGER NOT NULL DEFAULT 0,
        recurring_period TEXT
      );

      CREATE INDEX IF NOT EXISTS idx_expenses_tenant ON expenses(tenant_id);
      CREATE INDEX IF NOT EXISTS idx_expenses_date ON expenses(date);
      CREATE INDEX IF NOT EXISTS idx_expenses_category ON expenses(category);

      CREATE TABLE IF NOT EXISTS cash_flow (
        id TEXT PRIMARY KEY,
        tenant_id TEXT NOT NULL DEFAULT 'default',
        type TEXT NOT NULL,
        amount REAL NOT NULL,
        category TEXT NOT NULL,
        description TEXT NOT NULL,
        reference_id TEXT,
        reference_type TEXT,
        date TEXT NOT NULL,
        payment_method TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_cashflow_tenant ON cash_flow(tenant_id);
      CREATE INDEX IF NOT EXISTS idx_cashflow_date ON cash_flow(date);
      CREATE INDEX IF NOT EXISTS idx_cashflow_type ON cash_flow(type);

      CREATE TABLE IF NOT EXISTS settings (
        key TEXT NOT NULL,
        tenant_id TEXT NOT NULL DEFAULT 'default',
        value TEXT NOT NULL,
        PRIMARY KEY (key, tenant_id)
      );
    `);
  }

  private async migrateTables(): Promise<void> {
    const db = this.db!;
    const tables = [
      "products", "stock_movements", "stock_alerts", "suppliers",
      "purchase_orders", "customers", "orders", "expenses", "cash_flow",
    ];
    for (const table of tables) {
      const cols = db.exec(`PRAGMA table_info(${table})`);
      const names = cols.length ? cols[0].values.map((v) => v[1] as string) : [];
      if (names.length === 0) continue;
      if (!names.includes("tenant_id")) {
        try {
          db.exec(`ALTER TABLE ${table} ADD COLUMN tenant_id TEXT NOT NULL DEFAULT 'default'`);
        } catch {
          db.exec(`ALTER TABLE ${table} ADD COLUMN tenant_id TEXT DEFAULT 'default'`);
        }
        db.exec(`UPDATE ${table} SET tenant_id = 'default' WHERE tenant_id IS NULL`);
        db.exec(`CREATE INDEX IF NOT EXISTS idx_${table}_tenant ON ${table}(tenant_id)`);
      }
    }
    const settingsCols = db.exec("PRAGMA table_info(settings)");
    const settingsNames = settingsCols.length ? settingsCols[0].values.map((v) => v[1] as string) : [];
    if (settingsNames.length > 0 && !settingsNames.includes("tenant_id")) {
      db.exec("ALTER TABLE settings RENAME TO settings_old");
      db.exec(`CREATE TABLE settings (
        key TEXT NOT NULL,
        tenant_id TEXT NOT NULL DEFAULT 'default',
        value TEXT NOT NULL,
        PRIMARY KEY (key, tenant_id)
      )`);
      db.exec("INSERT INTO settings (key, tenant_id, value) SELECT key, 'default', value FROM settings_old");
      db.exec("DROP TABLE settings_old");
    }
    await this.persist();
  }

  private parseRow<T>(row: Record<string, unknown>): T {
    const values: Record<string, unknown> = { ...row };
    if (typeof values.tags === "string") values.tags = JSON.parse(values.tags);
    if (typeof values.items === "string") values.items = JSON.parse(values.items);
    if (values.created_at) values.created_at = new Date(values.created_at as string);
    if (values.updated_at) values.updated_at = new Date(values.updated_at as string);
    if (values.delivered_at) values.delivered_at = new Date(values.delivered_at as string);
    if (values.last_order_at) values.last_order_at = new Date(values.last_order_at as string);
    if (values.date) values.date = new Date(values.date as string);
    const parsed: Record<string, unknown> = {};
    for (const key of Object.keys(values)) {
      parsed[key] = values[key];
      const camel = key.replace(/_([a-z])/g, (_, letter: string) => letter.toUpperCase());
      if (camel !== key) parsed[camel] = values[key];
    }
    return parsed as T;
  }

  // ---------- Products ----------

  private productRepo: ProductRepository | null = null;

  get products(): ProductRepository {
    if (this.productRepo) return this.productRepo;
    this.productRepo = {
      create: async (product, tenantId = DEFAULT_TENANT_ID) => {
        await this.ensureInitialized();
        const id = randomUUID();
        const now = new Date().toISOString();
        this.db!.prepare(`
          INSERT INTO products (id, tenant_id, name, description, category, purchase_price, sale_price, stock, min_stock, unit, barcode, tags, is_service, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).run([
          id, tenantId, product.name, product.description ?? null, product.category, product.purchasePrice, product.salePrice,
          product.stock, product.minStock, product.unit, product.barcode ?? null, JSON.stringify(product.tags),
          product.isService ? 1 : 0, now, now
        ]);
        await this.persist();
        const created = await this.products.findById(id, tenantId);
        if (!created) throw new Error("Failed to create product");
        return created;
      },
      findById: async (id, tenantId = DEFAULT_TENANT_ID) => {
        await this.ensureInitialized();
        const row = this.execRow("SELECT * FROM products WHERE id = ? AND tenant_id = ?", [id, tenantId]) as Product | undefined;
        return row ? this.parseRow<Product>(row) : null;
      },
      findAll: async (filters = {}, tenantId = DEFAULT_TENANT_ID) => {
        await this.ensureInitialized();
        const conditions: string[] = ["tenant_id = ?"];
        const params: unknown[] = [tenantId];
        if (filters.category) { conditions.push("category = ?"); params.push(filters.category); }
        if (filters.lowStock) { conditions.push("stock <= min_stock"); }
        if (filters.isService !== undefined) { conditions.push("is_service = ?"); params.push(filters.isService ? 1 : 0); }
        if (filters.search) { conditions.push("(name LIKE ? OR description LIKE ?)"); params.push(`%${filters.search}%`, `%${filters.search}%`); }
        const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
        const rows = this.execRows(`SELECT * FROM products ${where}`, params);
        return rows.map((r) => this.parseRow<Product>(r));
      },
      update: async (id, data, tenantId = DEFAULT_TENANT_ID) => {
        await this.ensureInitialized();
        const existing = await this.products.findById(id, tenantId);
        if (!existing) return null;
        const updated: Product = { ...existing, ...data, id, updatedAt: new Date() };
        this.db!.prepare(`
          UPDATE products SET name = ?, description = ?, category = ?, purchase_price = ?, sale_price = ?,
          stock = ?, min_stock = ?, unit = ?, barcode = ?, tags = ?, is_service = ?, updated_at = ?
          WHERE id = ? AND tenant_id = ?
        `).run([
          updated.name, updated.description ?? null, updated.category, updated.purchasePrice, updated.salePrice,
          updated.stock, updated.minStock, updated.unit, updated.barcode ?? null, JSON.stringify(updated.tags),
          updated.isService ? 1 : 0, new Date().toISOString(), id, tenantId
        ]);
        await this.persist();
        return this.products.findById(id, tenantId);
      },
      delete: async (id, tenantId = DEFAULT_TENANT_ID) => {
        await this.ensureInitialized();
        const result = this.db!.prepare("DELETE FROM products WHERE id = ? AND tenant_id = ?").run([id, tenantId]);
        await this.persist();
        return result.changes > 0;
      },
      getLowStock: async (tenantId = DEFAULT_TENANT_ID) => {
        await this.ensureInitialized();
        const rows = this.execRows("SELECT * FROM products WHERE stock <= min_stock AND tenant_id = ?", [tenantId]);
        return rows.map((r) => this.parseRow<Product>(r));
      },
      getStockValue: async (tenantId = DEFAULT_TENANT_ID) => {
        await this.ensureInitialized();
        const row = this.execRow("SELECT SUM(stock * (sale_price - purchase_price)) AS value FROM products WHERE tenant_id = ?", [tenantId]);
        return (row?.value as number) ?? 0;
      },
      updateProduct: async (id, data, tenantId = DEFAULT_TENANT_ID) => {
        await this.ensureInitialized();
        const existing = await this.products.findById(id, tenantId);
        if (!existing) return null;
        const updated: Product = { ...existing, ...data, id, updatedAt: new Date() };
        this.db!.prepare(`
          UPDATE products SET name = ?, description = ?, category = ?, purchase_price = ?, sale_price = ?,
          stock = ?, min_stock = ?, unit = ?, barcode = ?, tags = ?, is_service = ?, updated_at = ?
          WHERE id = ? AND tenant_id = ?
        `).run([
          updated.name, updated.description ?? null, updated.category, updated.purchasePrice, updated.salePrice,
          updated.stock, updated.minStock, updated.unit, updated.barcode ?? null, JSON.stringify(updated.tags),
          updated.isService ? 1 : 0, new Date().toISOString(), id, tenantId
        ]);
        await this.persist();
        return this.products.findById(id, tenantId);
      },
      deleteProduct: async (id, tenantId = DEFAULT_TENANT_ID) => {
        await this.ensureInitialized();
        const result = this.db!.prepare("DELETE FROM products WHERE id = ? AND tenant_id = ?").run([id, tenantId]);
        await this.persist();
        return result.changes > 0;
      },
      getMovements: async (productId, limit = 100, tenantId = DEFAULT_TENANT_ID) => {
        await this.ensureInitialized();
        const rows = this.execRows(
          "SELECT * FROM stock_movements WHERE tenant_id = ? AND (? IS NULL OR product_id = ?) ORDER BY created_at DESC LIMIT ?",
          [tenantId, productId ?? null, productId ?? null, limit]
        );
        return rows.map((r) => ({
          ...r,
          unit_cost: r.unit_cost ?? undefined,
          total_cost: r.total_cost ?? undefined,
          reason: r.reason ?? undefined,
          reference_id: r.reference_id ?? undefined,
          reference_type: r.reference_type ?? undefined,
          performed_by: r.performed_by ?? undefined,
          notes: r.notes ?? undefined,
          created_at: new Date(r.created_at as string),
        })) as unknown as StockMovement[];
      },
      addMovement: async (movement, tenantId = DEFAULT_TENANT_ID) => {
        await this.ensureInitialized();
        const id = randomUUID();
        const now = new Date().toISOString();
        this.db!.prepare(`
          INSERT INTO stock_movements (id, tenant_id, product_id, type, quantity, unit_cost, total_cost, reason, reference_id, reference_type, performed_by, notes, created_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).run([
          id, tenantId, movement.productId, movement.type, movement.quantity, movement.unitCost ?? null,
          movement.totalCost ?? null, movement.reason ?? null, movement.referenceId ?? null,
          movement.referenceType ?? null, movement.performedBy ?? null, movement.notes ?? null, now
        ]);
        await this.persist();
        return { ...movement, id, createdAt: new Date(now) };
      },
      getAlerts: async (acknowledged, tenantId = DEFAULT_TENANT_ID) => {
        await this.ensureInitialized();
        const rows = this.execRows(
          acknowledged === undefined ? "SELECT * FROM stock_alerts WHERE tenant_id = ? ORDER BY created_at DESC"
            : "SELECT * FROM stock_alerts WHERE tenant_id = ? AND acknowledged = ? ORDER BY created_at DESC",
          [tenantId, acknowledged ? 1 : 0]
        );
        return rows.map((r) => this.parseRow<StockAlert>(r));
      },
      getAlertsByProduct: async (productId, tenantId = DEFAULT_TENANT_ID) => {
        await this.ensureInitialized();
        const rows = this.execRows("SELECT * FROM stock_alerts WHERE product_id = ? AND tenant_id = ? ORDER BY created_at DESC", [productId, tenantId]);
        return rows.map((r) => this.parseRow<StockAlert>(r));
      },
      createAlert: async (alert, tenantId = DEFAULT_TENANT_ID) => {
        await this.ensureInitialized();
        const id = randomUUID();
        const now = new Date().toISOString();
        this.db!.prepare(`
          INSERT INTO stock_alerts (id, tenant_id, product_id, alert_level, last_customer_name, last_customer_phone, message, message_nouchi, acknowledged, acknowledged_by, acknowledged_at, created_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).run([
          id, tenantId, alert.productId, alert.alertLevel, alert.lastCustomerName ?? null,
          alert.lastCustomerPhone ?? null, alert.message, alert.messageNouchi ?? null,
          alert.acknowledged ? 1 : 0, alert.acknowledgedBy ?? null,
          alert.acknowledgedAt?.toISOString() ?? null, now
        ]);
        await this.persist();
        return { ...alert, id, createdAt: new Date(now) };
      },
      acknowledgeAlert: async (id, acknowledgedBy, tenantId = DEFAULT_TENANT_ID) => {
        await this.ensureInitialized();
        const existing = this.execRow("SELECT * FROM stock_alerts WHERE id = ? AND tenant_id = ?", [id, tenantId]);
        if (!existing) return null;
        const updatedAt = new Date().toISOString();
        this.db!.prepare("UPDATE stock_alerts SET acknowledged = 1, acknowledged_by = ?, acknowledged_at = ? WHERE id = ? AND tenant_id = ?")
          .run([acknowledgedBy, updatedAt, id, tenantId]);
        await this.persist();
        const row = this.execRow("SELECT * FROM stock_alerts WHERE id = ? AND tenant_id = ?", [id, tenantId]);
        return row ? this.parseRow<StockAlert>(row) : null;
      },
      getSuppliers: async (tenantId = DEFAULT_TENANT_ID) => {
        await this.ensureInitialized();
        const rows = this.execRows("SELECT * FROM suppliers WHERE tenant_id = ? ORDER BY name", [tenantId]);
        return rows.map((r) => ({
          ...r,
          contactName: r.contact_name ?? undefined,
          phone: r.phone ?? undefined,
          email: r.email ?? undefined,
          address: r.address ?? undefined,
          city: r.city ?? undefined,
          paymentTerms: r.payment_terms ?? undefined,
          notes: r.notes ?? undefined,
          isActive: r.is_active === 1,
          created_at: new Date(r.created_at as string),
          updated_at: new Date(r.updated_at as string),
        })) as unknown as Supplier[];
      },
      createSupplier: async (supplier, tenantId = DEFAULT_TENANT_ID) => {
        await this.ensureInitialized();
        const id = randomUUID();
        const now = new Date().toISOString();
        this.db!.prepare(`
          INSERT INTO suppliers (id, tenant_id, name, contact_name, phone, email, address, city, payment_terms, notes, is_active, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).run([
          id, tenantId, supplier.name, supplier.contactName ?? null, supplier.phone ?? null, supplier.email ?? null,
          supplier.address ?? null, supplier.city ?? null, supplier.paymentTerms ?? null, supplier.notes ?? null,
          supplier.isActive ? 1 : 0, now, now
        ]);
        await this.persist();
        return { ...supplier, id, createdAt: new Date(now), updatedAt: new Date(now) };
      },
      updateSupplier: async (id, data, tenantId = DEFAULT_TENANT_ID) => {
        await this.ensureInitialized();
        const existing = (await this.products.getSuppliers(tenantId)).find((s) => s.id === id);
        if (!existing) return null;
        const updated: Supplier = { ...existing, ...data, id, updatedAt: new Date() };
        this.db!.prepare(`
          UPDATE suppliers SET name = ?, contact_name = ?, phone = ?, email = ?, address = ?, city = ?, payment_terms = ?,
          notes = ?, is_active = ?, updated_at = ?
          WHERE id = ? AND tenant_id = ?
        `).run([
          updated.name, updated.contactName ?? null, updated.phone ?? null, updated.email ?? null, updated.address ?? null,
          updated.city ?? null, updated.paymentTerms ?? null, updated.notes ?? null, updated.isActive ? 1 : 0,
          new Date().toISOString(), id, tenantId
        ]);
        await this.persist();
        return this.products.getSuppliers(tenantId).then((list) => list.find((s) => s.id === id) ?? null);
      },
      deleteSupplier: async (id, tenantId = DEFAULT_TENANT_ID) => {
        await this.ensureInitialized();
        const result = this.db!.prepare("DELETE FROM suppliers WHERE id = ? AND tenant_id = ?").run([id, tenantId]);
        await this.persist();
        return result.changes > 0;
      },
      getPurchaseOrders: async (tenantId = DEFAULT_TENANT_ID) => {
        await this.ensureInitialized();
        const rows = this.execRows("SELECT * FROM purchase_orders WHERE tenant_id = ? ORDER BY created_at DESC", [tenantId]);
        return rows.map((r) => ({
          ...r,
          items: typeof r.items === "string" ? JSON.parse(r.items as string) : r.items,
          expected_date: r.expected_date ? new Date(r.expected_date as string) : undefined,
          received_date: r.received_date ? new Date(r.received_date as string) : undefined,
          created_at: new Date(r.created_at as string),
          updated_at: new Date(r.updated_at as string),
        })) as unknown as PurchaseOrder[];
      },
      createPurchaseOrder: async (po, tenantId = DEFAULT_TENANT_ID) => {
        await this.ensureInitialized();
        const id = randomUUID();
        const now = new Date().toISOString();
        this.db!.prepare(`
          INSERT INTO purchase_orders (id, tenant_id, supplier_id, supplier_name, items, subtotal, tax, shipping, total, status,
          expected_date, received_date, notes, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).run([
          id, tenantId, po.supplierId ?? null, po.supplierName, JSON.stringify(po.items), po.subtotal, po.tax, po.shipping,
          po.total, po.status, po.expectedDate?.toISOString() ?? null, po.receivedDate?.toISOString() ?? null,
          po.notes ?? null, now, now
        ]);
        await this.persist();
        return { ...po, id, createdAt: new Date(now), updatedAt: new Date(now) };
      },
      updatePurchaseOrder: async (id, data, tenantId = DEFAULT_TENANT_ID) => {
        await this.ensureInitialized();
        const existing = (await this.products.getPurchaseOrders(tenantId)).find((p) => p.id === id);
        if (!existing) return null;
        const updated: PurchaseOrder = { ...existing, ...data, id, updatedAt: new Date() };
        this.db!.prepare(`
          UPDATE purchase_orders SET supplier_id = ?, supplier_name = ?, items = ?, subtotal = ?, tax = ?, shipping = ?,
          total = ?, status = ?, expected_date = ?, received_date = ?, notes = ?, updated_at = ?
          WHERE id = ? AND tenant_id = ?
        `).run([
          updated.supplierId ?? null, updated.supplierName, JSON.stringify(updated.items), updated.subtotal, updated.tax,
          updated.shipping, updated.total, updated.status, updated.expectedDate?.toISOString() ?? null,
          updated.receivedDate?.toISOString() ?? null, updated.notes ?? null, new Date().toISOString(), id, tenantId
        ]);
        await this.persist();
        return this.products.getPurchaseOrders(tenantId).then((list) => list.find((p) => p.id === id) ?? null);
      },
      receivePurchaseOrder: async (id, receivedItems, tenantId = DEFAULT_TENANT_ID) => {
        await this.ensureInitialized();
        const po = await this.products.getPurchaseOrders(tenantId).then((list) => list.find((p) => p.id === id));
        if (!po) return null;
        for (const item of receivedItems) {
          const product = await this.products.findById(item.productId, tenantId);
          if (!product) return null;
          await this.products.updateProduct(item.productId, {
            stock: product.stock + item.quantity,
          }, tenantId);
          await this.products.addMovement({
            productId: item.productId,
            productName: product.name,
            type: "entree",
            quantity: item.quantity,
            reason: "bon de commande reçu",
            referenceId: po.id,
            referenceType: "purchase",
          }, tenantId);
        }
        const updated: PurchaseOrder = {
          ...po,
          status: "received",
          receivedDate: new Date(),
          updatedAt: new Date(),
        };
        this.db!.prepare("UPDATE purchase_orders SET status = ?, received_date = ?, updated_at = ? WHERE id = ? AND tenant_id = ?")
          .run([updated.status, updated.receivedDate!.toISOString(), new Date().toISOString(), id, tenantId]);
        await this.persist();
        return this.products.getPurchaseOrders(tenantId).then((list) => list.find((p) => p.id === id) ?? null);
      },
    };
    return this.productRepo;
  }

  // ---------- Customers ----------

  private customerRepo: CustomerRepository | null = null;

  get customers(): CustomerRepository {
    if (this.customerRepo) return this.customerRepo;
    this.customerRepo = {
      create: async (customer, tenantId = DEFAULT_TENANT_ID) => {
        await this.ensureInitialized();
        const id = randomUUID();
        const now = new Date().toISOString();
        this.db!.prepare(`
          INSERT INTO customers (id, tenant_id, name, phone, email, address, city, total_spent, orders_count, tags, notes, created_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, 0, 0, ?, ?, ?)
        `).run([id, tenantId, customer.name, customer.phone ?? null, customer.email ?? null, customer.address ?? null,
          customer.city ?? null, JSON.stringify(customer.tags ?? []), customer.notes ?? null, now]);
        await this.persist();
        const created = await this.customers.findById(id, tenantId);
        if (!created) throw new Error("Failed to create customer");
        return created;
      },
      findById: async (id, tenantId = DEFAULT_TENANT_ID) => {
        await this.ensureInitialized();
        const row = this.execRow("SELECT * FROM customers WHERE id = ? AND tenant_id = ?", [id, tenantId]) as Customer | undefined;
        return row ? this.parseRow<Customer>(row) : null;
      },
      findAll: async (filters = {}, tenantId = DEFAULT_TENANT_ID) => {
        await this.ensureInitialized();
        const conditions: string[] = ["tenant_id = ?"];
        const params: unknown[] = [tenantId];
        if (filters.city) { conditions.push("city = ?"); params.push(filters.city); }
        if (filters.hasOrders) { conditions.push("orders_count > 0"); }
        if (filters.tags) { conditions.push("tags LIKE ?"); params.push(`%${filters.tags.join("%")}%`); }
        if (filters.search) { conditions.push("(name LIKE ? OR phone LIKE ? OR email LIKE ?)"); params.push(`%${filters.search}%`, `%${filters.search}%`, `%${filters.search}%`); }
        const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
        const rows = this.execRows(`SELECT * FROM customers ${where} ORDER BY total_spent DESC`, params);
        return rows.map((r) => this.parseRow<Customer>(r));
      },
      update: async (id, data, tenantId = DEFAULT_TENANT_ID) => {
        await this.ensureInitialized();
        const existing = await this.customers.findById(id, tenantId);
        if (!existing) return null;
        const updated: Customer = { ...existing, ...data, id };
        this.db!.prepare(`
          UPDATE customers SET name = ?, phone = ?, email = ?, address = ?, city = ?, total_spent = ?,
          orders_count = ?, last_order_at = ?, tags = ?, notes = ? WHERE id = ? AND tenant_id = ?
        `).run([updated.name, updated.phone ?? null, updated.email ?? null, updated.address ?? null, updated.city ?? null,
          updated.totalSpent, updated.ordersCount, updated.lastOrderAt?.toISOString() ?? null,
          JSON.stringify(updated.tags), updated.notes ?? null, id, tenantId]);
        await this.persist();
        return this.customers.findById(id, tenantId);
      },
      delete: async (id, tenantId = DEFAULT_TENANT_ID) => {
        await this.ensureInitialized();
        const result = this.db!.prepare("DELETE FROM customers WHERE id = ? AND tenant_id = ?").run([id, tenantId]);
        await this.persist();
        return result.changes > 0;
      },
      getTopCustomers: async (limit = 10, tenantId = DEFAULT_TENANT_ID) => {
        await this.ensureInitialized();
        const rows = this.execRows("SELECT * FROM customers WHERE tenant_id = ? ORDER BY total_spent DESC LIMIT ?", [tenantId, limit]);
        return rows.map((r) => this.parseRow<Customer>(r));
      },
    };
    return this.customerRepo;
  }

  // ---------- Orders ----------

  private orderRepo: OrderRepository | null = null;

  get orders(): OrderRepository {
    if (this.orderRepo) return this.orderRepo;
    this.orderRepo = {
      create: async (order, tenantId = DEFAULT_TENANT_ID) => {
        await this.ensureInitialized();
        const id = randomUUID();
        const now = new Date().toISOString();
        this.db!.prepare(`
          INSERT INTO orders (id, tenant_id, customer_id, customer_name, items, subtotal, discount, tax, shipping, total,
          payment_method, payment_status, status, notes, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).run([id, tenantId, order.customerId ?? null, order.customerName ?? null, JSON.stringify(order.items),
          order.subtotal, order.discount, order.tax, order.shipping, order.total, order.paymentMethod,
          order.paymentStatus, order.status, order.notes ?? null, now, now]);
        await this.persist();
        const created = await this.orders.findById(id, tenantId);
        if (!created) throw new Error("Failed to create order");
        return created;
      },
      findById: async (id, tenantId = DEFAULT_TENANT_ID) => {
        await this.ensureInitialized();
        const row = this.execRow("SELECT * FROM orders WHERE id = ? AND tenant_id = ?", [id, tenantId]) as Order | undefined;
        return row ? this.parseRow<Order>(row) : null;
      },
      findAll: async (filters = {}, tenantId = DEFAULT_TENANT_ID) => {
        await this.ensureInitialized();
        const conditions: string[] = ["tenant_id = ?"];
        const params: unknown[] = [tenantId];
        if (filters.status) { conditions.push("status = ?"); params.push(filters.status); }
        if (filters.paymentStatus) { conditions.push("payment_status = ?"); params.push(filters.paymentStatus); }
        if (filters.customerId) { conditions.push("customer_id = ?"); params.push(filters.customerId); }
        if (filters.customerName) { conditions.push("customer_name = ?"); params.push(filters.customerName); }
        if (filters.dateFrom) { conditions.push("created_at >= ?"); params.push(filters.dateFrom.toISOString()); }
        if (filters.dateTo) { conditions.push("created_at <= ?"); params.push(filters.dateTo.toISOString()); }
        const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
        const rows = this.execRows(`SELECT * FROM orders ${where} ORDER BY created_at DESC`, params);
        return rows.map((r) => this.parseRow<Order>(r));
      },
      update: async (id, data, tenantId = DEFAULT_TENANT_ID) => {
        await this.ensureInitialized();
        const existing = await this.orders.findById(id, tenantId);
        if (!existing) return null;
        const updated: Order = { ...existing, ...data, id, updatedAt: new Date() };
        this.db!.prepare(`
          UPDATE orders SET customer_id = ?, customer_name = ?, items = ?, subtotal = ?, discount = ?, tax = ?,
          shipping = ?, total = ?, payment_method = ?, payment_status = ?, status = ?, notes = ?, delivered_at = ?, updated_at = ?
          WHERE id = ? AND tenant_id = ?
        `).run([updated.customerId ?? null, updated.customerName ?? null, JSON.stringify(updated.items),
          updated.subtotal, updated.discount, updated.tax, updated.shipping, updated.total, updated.paymentMethod,
          updated.paymentStatus, updated.status, updated.notes ?? null,
          updated.deliveredAt?.toISOString() ?? null, new Date().toISOString(), id, tenantId]);
        await this.persist();
        return this.orders.findById(id, tenantId);
      },
      delete: async (id, tenantId = DEFAULT_TENANT_ID) => {
        await this.ensureInitialized();
        const result = this.db!.prepare("DELETE FROM orders WHERE id = ? AND tenant_id = ?").run([id, tenantId]);
        await this.persist();
        return result.changes > 0;
      },
      getByDateRange: async (start, end, tenantId = DEFAULT_TENANT_ID) => {
        await this.ensureInitialized();
        const rows = this.execRows("SELECT * FROM orders WHERE tenant_id = ? AND created_at >= ? AND created_at <= ? ORDER BY created_at",
          [tenantId, start.toISOString(), end.toISOString()]);
        return rows.map((r) => this.parseRow<Order>(r));
      },
      getDailySales: async (date, tenantId = DEFAULT_TENANT_ID) => {
        await this.ensureInitialized();
        const start = new Date(date); start.setHours(0, 0, 0, 0);
        const end = new Date(date); end.setHours(23, 59, 59, 999);
        const row = this.execRow("SELECT SUM(total) AS total FROM orders WHERE tenant_id = ? AND created_at >= ? AND created_at <= ? AND status != 'cancelled'",
          [tenantId, start.toISOString(), end.toISOString()]);
        return (row?.total as number) ?? 0;
      },
      getMonthlySales: async (year, month, tenantId = DEFAULT_TENANT_ID) => {
        await this.ensureInitialized();
        const start = new Date(year, month - 1, 1);
        const end = new Date(year, month, 1);
        const row = this.execRow("SELECT SUM(total) AS total FROM orders WHERE tenant_id = ? AND created_at >= ? AND created_at < ? AND status != 'cancelled'",
          [tenantId, start.toISOString(), end.toISOString()]);
        return (row?.total as number) ?? 0;
      },
    };
    return this.orderRepo;
  }

  // ---------- Expenses ----------

  private expenseRepo: ExpenseRepository | null = null;

  get expenses(): ExpenseRepository {
    if (this.expenseRepo) return this.expenseRepo;
    this.expenseRepo = {
      create: async (expense, tenantId = DEFAULT_TENANT_ID) => {
        await this.ensureInitialized();
        const id = randomUUID();
        this.db!.prepare(`
          INSERT INTO expenses (id, tenant_id, category, description, amount, payment_method, date, receipt, is_recurring, recurring_period)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).run([id, tenantId, expense.category, expense.description, expense.amount, expense.paymentMethod,
          new Date(expense.date).toISOString(), expense.receipt ?? null, expense.isRecurring ? 1 : 0, expense.recurringPeriod ?? null]);
        await this.persist();
        return this.expenses.findById(id, tenantId) as Promise<Expense>;
      },
      findById: async (id, tenantId = DEFAULT_TENANT_ID) => {
        await this.ensureInitialized();
        const row = this.execRow("SELECT * FROM expenses WHERE id = ? AND tenant_id = ?", [id, tenantId]) as Expense | undefined;
        return row ? this.parseRow<Expense>(row) : null;
      },
      findAll: async (filters = {}, tenantId = DEFAULT_TENANT_ID) => {
        await this.ensureInitialized();
        const conditions: string[] = ["tenant_id = ?"];
        const params: unknown[] = [tenantId];
        if (filters.category) { conditions.push("category = ?"); params.push(filters.category); }
        if (filters.dateFrom) { conditions.push("date >= ?"); params.push(filters.dateFrom.toISOString()); }
        if (filters.dateTo) { conditions.push("date <= ?"); params.push(filters.dateTo.toISOString()); }
        if (filters.isRecurring !== undefined) { conditions.push("is_recurring = ?"); params.push(filters.isRecurring ? 1 : 0); }
        const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
        const rows = this.execRows(`SELECT * FROM expenses ${where} ORDER BY date DESC`, params);
        return rows.map((r) => this.parseRow<Expense>(r));
      },
      update: async (id, data, tenantId = DEFAULT_TENANT_ID) => {
        await this.ensureInitialized();
        const existing = await this.expenses.findById(id, tenantId);
        if (!existing) return null;
        const updated: Expense = { ...existing, ...data, id };
        this.db!.prepare(`
          UPDATE expenses SET category = ?, description = ?, amount = ?, payment_method = ?, date = ?, receipt = ?,
          is_recurring = ?, recurring_period = ? WHERE id = ? AND tenant_id = ?
        `).run([updated.category, updated.description, updated.amount, updated.paymentMethod,
          new Date(updated.date).toISOString(), updated.receipt ?? null, updated.isRecurring ? 1 : 0, updated.recurringPeriod ?? null, id, tenantId]);
        await this.persist();
        return this.expenses.findById(id, tenantId);
      },
      delete: async (id, tenantId = DEFAULT_TENANT_ID) => {
        await this.ensureInitialized();
        const result = this.db!.prepare("DELETE FROM expenses WHERE id = ? AND tenant_id = ?").run([id, tenantId]);
        await this.persist();
        return result.changes > 0;
      },
      getByCategory: async (category, tenantId = DEFAULT_TENANT_ID) => {
        await this.ensureInitialized();
        const rows = this.execRows("SELECT * FROM expenses WHERE tenant_id = ? AND category = ? ORDER BY date DESC", [tenantId, category]);
        return rows.map((r) => this.parseRow<Expense>(r));
      },
      getTotalByPeriod: async (start, end, tenantId = DEFAULT_TENANT_ID) => {
        await this.ensureInitialized();
        const row = this.execRow("SELECT SUM(amount) AS total FROM expenses WHERE tenant_id = ? AND date >= ? AND date <= ?",
          [tenantId, start.toISOString(), end.toISOString()]);
        return (row?.total as number) ?? 0;
      },
    };
    return this.expenseRepo;
  }

  // ---------- Cash Flow ----------

  private cashFlowRepo: CashFlowRepository | null = null;

  get cashFlow(): CashFlowRepository {
    if (this.cashFlowRepo) return this.cashFlowRepo;
    this.cashFlowRepo = {
      create: async (entry, tenantId = DEFAULT_TENANT_ID) => {
        await this.ensureInitialized();
        const id = randomUUID();
        this.db!.prepare(`
          INSERT INTO cash_flow (id, tenant_id, type, amount, category, description, reference_id, reference_type, date, payment_method)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).run([id, tenantId, entry.type, entry.amount, entry.category, entry.description, entry.referenceId ?? null,
          entry.referenceType ?? null, new Date(entry.date).toISOString(), entry.paymentMethod]);
        await this.persist();
        return this.cashFlow.findAll({ dateFrom: new Date(entry.date) }, tenantId).then((list) => list.find((e) => e.id === id)!);
      },
      findAll: async (filters = {}, tenantId = DEFAULT_TENANT_ID) => {
        await this.ensureInitialized();
        const conditions: string[] = ["tenant_id = ?"];
        const params: unknown[] = [tenantId];
        if (filters.type) { conditions.push("type = ?"); params.push(filters.type); }
        if (filters.category) { conditions.push("category = ?"); params.push(filters.category); }
        if (filters.dateFrom) { conditions.push("date >= ?"); params.push(filters.dateFrom.toISOString()); }
        if (filters.dateTo) { conditions.push("date <= ?"); params.push(filters.dateTo.toISOString()); }
        if (filters.paymentMethod) { conditions.push("payment_method = ?"); params.push(filters.paymentMethod); }
        const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
        const rows = this.execRows(`SELECT * FROM cash_flow ${where} ORDER BY date DESC`, params);
        return rows.map((r) => this.parseRow<CashFlowEntry>(r));
      },
      getBalance: async (tenantId = DEFAULT_TENANT_ID) => {
        await this.ensureInitialized();
        const row = this.execRow("SELECT SUM(CASE WHEN type = 'income' THEN amount ELSE -amount END) AS balance FROM cash_flow WHERE tenant_id = ?", [tenantId]);
        return (row?.balance as number) ?? 0;
      },
      getBalanceByPeriod: async (start, end, tenantId = DEFAULT_TENANT_ID) => {
        await this.ensureInitialized();
        const row = this.execRow(
          "SELECT SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END) AS income, SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END) AS expense FROM cash_flow WHERE tenant_id = ? AND date >= ? AND date <= ?",
          [tenantId, start.toISOString(), end.toISOString()]
        );
        const income = (row?.income as number) ?? 0;
        const expense = (row?.expense as number) ?? 0;
        return { income, expense, balance: income - expense };
      },
      getDailyCashFlow: async (date, tenantId = DEFAULT_TENANT_ID) => {
        await this.ensureInitialized();
        const start = new Date(date); start.setHours(0, 0, 0, 0);
        const end = new Date(date); end.setHours(23, 59, 59, 999);
        return this.cashFlow.findAll({ dateFrom: start, dateTo: end }, tenantId);
      },
    };
    return this.cashFlowRepo;
  }

  // ---------- Settings ----------

  private configRepo: ConfigRepository | null = null;

  get config(): ConfigRepository {
    if (this.configRepo) return this.configRepo;
    this.configRepo = {
      get: async (tenantId = DEFAULT_TENANT_ID): Promise<BusinessConfig | null> => {
        await this.ensureInitialized();
        const row = this.execRow("SELECT value FROM settings WHERE key = 'business_config' AND tenant_id = ?", [tenantId]) as { value: string } | undefined;
        return row ? JSON.parse(row.value) as BusinessConfig : null;
      },
      set: async (config: Partial<BusinessConfig>, tenantId = DEFAULT_TENANT_ID): Promise<BusinessConfig> => {
        await this.ensureInitialized();
        const existing = await this.config.get(tenantId);
        const merged = { ...(existing ?? {}), ...config };
        this.db!.prepare("INSERT OR REPLACE INTO settings (key, tenant_id, value) VALUES ('business_config', ?, ?)").run([tenantId, JSON.stringify(merged)]);
        await this.persist();
        return merged as BusinessConfig;
      },
    };
    return this.configRepo;
  }

  async close(): Promise<void> {
    if (this.db) {
      await this.persist();
      this.db.close();
      this.db = null;
    }
    this.initializing = null;
  }
}
