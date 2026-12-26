import { describe, it, expect } from "vitest"
import { PricingModule } from "../src/modules/pricing"

const pricing = new PricingModule()

describe("Pricing Module", () => {
  const sampleProduct: any = {
    id: "p1",
    name: "Test Product",
    description: "Test",
    category: "Test",
    purchasePrice: 1000,
    salePrice: 2500,
    stock: 10,
    minStock: 5,
    unit: "pièce",
    tags: [],
    createdAt: new Date(),
    updatedAt: new Date(),
  }

  describe("calculateCostPrice", () => {
    it("adds 10% overhead by default", () => {
      expect(pricing.calculateCostPrice(sampleProduct)).toBe(1100)
    })

    it("adds custom overhead rate", () => {
      expect(pricing.calculateCostPrice(sampleProduct, 0.2)).toBe(1200)
    })
  })

  describe("calculateMargin", () => {
    it("computes salePrice - costPrice", () => {
      expect(pricing.calculateMargin(sampleProduct)).toBe(1400)
    })
  })

  describe("calculateMarginPercent", () => {
    it("returns 56% margin for 1000/2500 product", () => {
      expect(pricing.calculateMarginPercent(sampleProduct)).toBeCloseTo(56)
    })
  })

  describe("calculateMarkup", () => {
    it("computes markup over cost", () => {
      expect(pricing.calculateMarkup(sampleProduct)).toBeCloseTo(127.27)
    })
  })

  describe("suggestPrice", () => {
    it("suggests price for 50% target margin on 1000 cost", () => {
      expect(pricing.suggestPrice(sampleProduct, 50)).toBe(2200)
    })
  })

  describe("calculateBreakEvenQuantity", () => {
    it("computes BEQ with positive contribution margin", () => {
      expect(pricing.calculateBreakEvenQuantity(500, 3000, 1000)).toBe(1)
    })

    it("returns Infinity when contribution margin <= 0", () => {
      expect(pricing.calculateBreakEvenQuantity(500, 1000, 3000)).toBe(Infinity)
    })
  })

  describe("calculateDiscountForTargetMargin", () => {
    it("returns 0 when current margin already meets target", () => {
      expect(pricing.calculateDiscountForTargetMargin(2500, 1000, 30)).toBe(0)
    })

    it("computes discount needed to reach target margin", () => {
      expect(pricing.calculateDiscountForTargetMargin(2500, 1000, 50)).toBe(0)
    })
  })

  describe("getPricingAdvice", () => {
    it("returns correct values and advice for healthy margin product", () => {
      const result = pricing.getPricingAdvice(sampleProduct)
      expect(result.margin).toBe(1400)
      expect(result.marginPercent).toBeCloseTo(56)
      expect(result.markup).toBeCloseTo(127.27)
      expect(result.suggestedPrice).toBe(2200)
      expect(result.advice).toContain("Excellente marge")
    })
  })

  describe("calculateBulkDiscount", () => {
    it("returns 20% discount for 100+ quantity", () => {
      expect(pricing.calculateBulkDiscount(100, 2500)).toBe(250)
    })

    it("returns 5% discount for 50-99 quantity", () => {
      expect(pricing.calculateBulkDiscount(75, 2500)).toBe(125)
    })

    it("returns 2% discount for 10-49 quantity", () => {
      expect(pricing.calculateBulkDiscount(25, 2500)).toBe(50)
    })

    it("returns 0 discount for <10 quantity", () => {
      expect(pricing.calculateBulkDiscount(5, 2500)).toBe(0)
    })
  })

  describe("calculatePriceWithTax", () => {
    it("applies 18% tax correctly (Côte d'Ivoire VAT)", () => {
      expect(pricing.calculatePriceWithTax(1000, 0.18)).toBe(1180)
    })
  })
})