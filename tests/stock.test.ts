import { describe, it, expect, beforeEach } from "vitest"
import { StockService } from "../src/modules/stock/service"
import { DemoStockRepository } from "../src/modules/stock/demo-repository"
import { EventEmitter, BusinessEvents } from "../src/core/events"

describe("Stock Service", () => {
  let repo: DemoStockRepository
  let events: EventEmitter
  let service: StockService

  beforeEach(() => {
    repo = new DemoStockRepository()
    events = new EventEmitter()
    service = new StockService(repo, events)
  })

  describe("addProduct", () => {
    it("adds product and emits PRODUCT_CREATED", async () => {
      const emitted: any[] = []
      events.on(BusinessEvents.PRODUCT_CREATED, (e: any) => emitted.push(e))

      const added = await service.addProduct({
        name: "New Product",
        description: "New",
        category: "Test",
        purchasePrice: 800,
        salePrice: 1500,
        stock: 20,
        minStock: 10,
        unit: "pièce",
        tags: [],
      })

      expect(added.name).toBe("New Product")
      expect(emitted.length).toBe(1)
      expect(emitted[0].name).toBe("New Product")
    })
  })

  describe("updateProduct", () => {
    it("updates product and emits PRODUCT_UPDATED", async () => {
      const emitted: any[] = []
      events.on(BusinessEvents.PRODUCT_UPDATED, (e: any) => emitted.push(e))

      const demoProduct = await repo.findById("prod_karite_savon")
      if (demoProduct) {
        const updated = await service.updateProduct(demoProduct.id, { stock: 15 })
        expect(updated?.stock).toBe(15)
        expect(emitted.length).toBe(1)
        expect(emitted[0].stock).toBe(15)
      }
    })
  })

  describe("recordMovement - entree", () => {
    it("increases stock", async () => {
      const demoProduct = await repo.findById("prod_karite_savon")
      if (demoProduct) {
        const movement = await service.recordMovement(demoProduct.id, "entree", 5)
        expect(movement).not.toBeNull()
        // stock was 45, now 50
        expect((await repo.findById(demoProduct.id))?.stock).toBe(50)
      }
    })
  })

  describe("recordMovement - sortie", () => {
    it("decreases stock", async () => {
      const demoProduct = await repo.findById("prod_karite_savon")
      if (demoProduct) {
        const movement = await service.recordMovement(demoProduct.id, "sortie", 10)
        expect(movement).not.toBeNull()
        expect((await repo.findById(demoProduct.id))?.stock).toBe(35)
      }
    })

    it("throws on insufficient stock", async () => {
      const demoProduct = await repo.findById("prod_serum_niacinamide")
      if (demoProduct) {
        await expect(
          service.recordMovement(demoProduct.id, "sortie", 5),
        ).rejects.toThrow("Stock insuffisant")
      }
    })

    it("throws when quantity <= 0", async () => {
      const demoProduct = await repo.findById("prod_karite_savon")
      if (demoProduct) {
        await expect(
          service.recordMovement(demoProduct.id, "sortie", 0),
        ).rejects.toThrow("La quantité doit être positive")
      }
    })
  })

  describe("checkProductAlert", () => {
    it("does not emit info alert when stock > minStock", async () => {
      const emitted: any[] = []
      events.on("stock:alert", (e: any) => emitted.push(e))

      const demoProduct = await repo.findById("prod_karite_savon")
      if (demoProduct) {
        await service.checkProductAlert(demoProduct)
        // stock 45 / minStock 20, should be info level - no alert emitted for info
        expect(emitted.length).toBe(0)
      }
    })

    it("emits rupture level when stock <= 0", async () => {
      const emitted: any[] = []
      events.on("stock:alert", (e: any) => emitted.push(e))

      const demoProduct = await repo.findById("prod_serum_niacinamide")
      if (demoProduct) {
        await service.checkProductAlert(demoProduct)
        expect(emitted.length).toBeGreaterThan(0)
        expect(emitted[0].alertLevel).toBe("rupture")
      }
    })

    it("emits critical level when stock <= minStock / 2", async () => {
      const emitted: any[] = []
      events.on("stock:alert", (e: any) => emitted.push(e))

      // stock 5 / minStock 10 → ratio 0.5 → seuil "critical" inclusif
      const product = await repo.create({
        name: "Warning Product",
        description: "Test",
        category: "Test",
        purchasePrice: 1000,
        salePrice: 2000,
        stock: 5,
        minStock: 10,
        unit: "pièce",
        tags: [],
      })

      await service.checkProductAlert(product)
      expect(emitted.length).toBeGreaterThan(0)
      expect(emitted[0].alertLevel).toBe("critical")
    })
  })

  describe("getLowStockProducts", () => {
    it("returns products with stock <= minStock and stock > 0", async () => {
      const low = await service.getLowStockProducts()
      // prod_creme_karite has stock 8, minStock 15
      expect(low.some(p => p.id === "prod_creme_karite")).toBe(true)
    })
  })

  describe("getOutOfStockProducts", () => {
    it("returns products with stock <= 0", async () => {
      const out = await service.getOutOfStockProducts()
      // serum has stock 0
      expect(out.some(p => p.id === "prod_serum_niacinamide")).toBe(true)
    })
  })

  describe("getStockValue", () => {
    it("computes total stock value", async () => {
      const value = await service.getStockValue()
      expect(value).toBeGreaterThan(0)
    })
  })

  describe("getStockByCategory", () => {
    it("groups stock value by category", async () => {
      const byCat = await service.getStockByCategory()
      expect(byCat).toBeDefined()
      expect(typeof byCat).toBe("object")
      expect(Object.keys(byCat).length).toBeGreaterThan(0)
    })
  })

  describe("acknowledgeAlert", () => {
    it("acknowledges an alert and emits stock:acknowledged", async () => {
      const emitted: any[] = []
      events.on("stock:acknowledged", (e: any) => emitted.push(e))

      const demoProduct = await repo.findById("prod_serum_niacinamide")
      if (demoProduct) {
        const alert = await service.checkProductAlert(demoProduct)
        if (alert) {
          const ack = await service.acknowledgeAlert(alert.id, "test-user")
          expect(ack?.acknowledged).toBe(true)
          expect(emitted.length).toBe(1)
        }
      }
    })
  })
})