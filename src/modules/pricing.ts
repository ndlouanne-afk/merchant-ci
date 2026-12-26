import type { Module, ModuleContext, Product } from "../core/types.js";

export class PricingModule implements Module {
  name = "pricing";
  version = "1.0.0";

  private ctx!: ModuleContext;

  async init(context: ModuleContext): Promise<void> {
    this.ctx = context;
  }

  calculateCostPrice(product: Product, overheadRate = 0.1): number {
    return product.purchasePrice * (1 + overheadRate);
  }

  calculateMargin(product: Product, overheadRate = 0.1): number {
    return product.salePrice - this.calculateCostPrice(product, overheadRate);
  }

  calculateMarginPercent(product: Product, overheadRate = 0.1): number {
    const cost = this.calculateCostPrice(product, overheadRate);
    return product.salePrice > 0 ? ((product.salePrice - cost) / product.salePrice) * 100 : 0;
  }

  calculateMarkup(product: Product, overheadRate = 0.1): number {
    const cost = this.calculateCostPrice(product, overheadRate);
    return cost > 0 ? (product.salePrice / cost - 1) * 100 : 0;
  }

  suggestPrice(product: Product, targetMarginPercent: number = 50): number {
    const cost = this.calculateCostPrice(product);
    if (targetMarginPercent >= 100) return cost;
    return Math.round((cost / (1 - targetMarginPercent / 100)) / 100) * 100;
  }

  suggestPriceForCompetitor(competitorPrice: number, competitorCost: number, competitorMarginPercent: number): number {
    if (competitorMarginPercent >= 100) return competitorPrice;
    const targetPrice = competitorPrice * (1 - competitorMarginPercent / 100);
    return targetPrice;
  }

  calculateBreakEvenQuantity(fixedCosts: number, unitPrice: number, unitCost: number): number {
    const contributionMargin = unitPrice - unitCost;
    if (contributionMargin <= 0) return Infinity;
    return Math.ceil(fixedCosts / contributionMargin);
  }

  calculateDiscountForTargetMargin(currentPrice: number, currentCost: number, targetMarginPercent: number): number {
    const currentMargin = ((currentPrice - currentCost) / currentPrice) * 100;
    if (currentMargin >= targetMarginPercent) return 0;
    return currentPrice - (currentCost / (1 - targetMarginPercent / 100));
  }

  getPricingAdvice(product: Product): {
    margin: number;
    marginPercent: number;
    markup: number;
    suggestedPrice: number;
    advice: string;
  } {
    const margin = this.calculateMargin(product);
    const marginPercent = this.calculateMarginPercent(product);
    const markup = this.calculateMarkup(product);
    const suggestedPrice = this.suggestPrice(product, 50);

    let advice: string;
    if (marginPercent < 20) {
      advice = `Marge faible (${Math.round(marginPercent)}%). Réduisez le prix d'achat ou augmentez le prix de vente. Prix suggéré : ${suggestedPrice} FCFA.`;
    } else if (marginPercent < 40) {
      advice = `Marge acceptable (${Math.round(marginPercent)}%). Surveillez les promos pour ne pas descendre sous 20%.`;
    } else {
      advice = `Excellente marge (${Math.round(marginPercent)}%). Vous pouvez vous permettre des promotions ciblées.`;
    }

    return { margin, marginPercent, markup, suggestedPrice, advice };
  }

  calculateBulkDiscount(quantity: number, basePrice: number): number {
    if (quantity >= 100) return basePrice * 0.1;
    if (quantity >= 50) return basePrice * 0.05;
    if (quantity >= 10) return basePrice * 0.02;
    return 0;
  }

  calculatePriceWithTax(price: number, taxRate: number): number {
    return Math.round(price * (1 + taxRate));
  }
}