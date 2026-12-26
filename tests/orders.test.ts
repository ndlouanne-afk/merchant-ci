import { describe, it, expect } from "vitest"
import { OrderModule } from "../src/modules/orders"
import { SQLiteDatabase } from "../src/core/db"
import { EventEmitter } from "../src/core/events"

describe("Order Module - Order Total Calculation", () => {
  it("calculates subtotal correctly", async () => {
    const db = new SQLiteDatabase(":memory:")
    const module = new OrderModule()
    await module.init({
      db,
      events: new EventEmitter(),
      config: { taxRate: 0.18, orderPrefix: "CMD" },
      logger: console,
    } as any)

    const product = await db.products.create({
      name: "Test Product",
      description: "Test",
      category: "Test",
      purchasePrice: 1000,
      salePrice: 2500,
      stock: 10,
      minStock: 5,
      unit: "pièce",
      tags: [],
    })

    const customer = await db.customers.create({ name: "Client Test", phone: "0700000001" })

    const order = await module.createOrder({
      items: [{ productId: product.id, quantity: 2 }],
      customerId: customer.id,
      paymentMethod: "cash",
    })

    // subtotal = 2 * 2500 = 5000, tax = 5000 * 0.18 = 900, total = 5900
    expect(order.subtotal).toBe(5000)
    expect(order.total).toBe(5900)
  })

  it("applies discount and tax correctly", async () => {
    const db = new SQLiteDatabase(":memory:")
    const module = new OrderModule()
    await module.init({
      db,
      events: new EventEmitter(),
      config: { taxRate: 0.18, orderPrefix: "CMD" },
      logger: console,
    } as any)

    const product = await db.products.create({
      name: "Test Product",
      description: "Test",
      category: "Test",
      purchasePrice: 1000,
      salePrice: 2500,
      stock: 10,
      minStock: 5,
      unit: "pièce",
      tags: [],
    })

    const customer = await db.customers.create({ name: "Client Test", phone: "0700000002" })

    const order = await module.createOrder({
      items: [{ productId: product.id, quantity: 2 }],
      customerId: customer.id,
      paymentMethod: "cash",
      discount: 500,
    })

    // subtotal 5000, discount 500, tax on 4500 = 810, total 5310
    expect(order.subtotal).toBe(5000)
    expect(order.discount).toBe(500)
    expect(order.tax).toBe(810)
    expect(order.total).toBe(5310)
  })
})