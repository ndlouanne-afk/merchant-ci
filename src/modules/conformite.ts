import type { Module, ModuleContext, Order, Product } from "../core/types.js";

export class ConformiteModule implements Module {
  name = "conformite";
  version = "1.0.0";

  private ctx!: ModuleContext;

  async init(context: ModuleContext): Promise<void> {
    this.ctx = context;
  }

  async checkProductCompliance(product: Product): Promise<{
    ok: boolean;
    issues: string[];
  }> {
    const issues: string[] = [];
    if (!product.description) issues.push("Description manquante (obligatoire pour les produits cosmétiques)");
    if (product.category === "cosmétique" && !product.tags.includes("INCI")) {
      issues.push("Liste INCI manquante pour un produit cosmétique");
    }
    return { ok: issues.length === 0, issues };
  }

  async validateOrderForCompliance(order: Order): Promise<{
    ok: boolean;
    issues: string[];
  }> {
    const issues: string[] = [];
    if (order.total <= 0) issues.push("Total invalide");
    if (order.items.length === 0) issues.push("Commande sans articles");
    for (const item of order.items) {
      if (item.quantity <= 0) issues.push(`Quantité invalide pour ${item.productName}`);
    }
    return { ok: issues.length === 0, issues };
  }

  async getFactureRequirements(): Promise<{
    requiredFields: string[];
    mentions: string[];
  }> {
    return {
      requiredFields: ["Numéro de facture", "Date", "Nom du client", "Adresse", "Numéro de téléphone", "Description des produits", "Prix unitaire", "Quantité", "Montant total", "TVA", "Conditions de paiement", "Numéro de TVA du commerçant"],
      mentions: ["TVA applicable au taux légal en vigueur", "Droit de rétractation de 14 jours (sauf produits hygiène ouverts)", "Référence législation OHADA / Code des marchandises"],
    };
  }

  async getFactureNumber(prefix: string, sequence: number): Promise<string> {
    const year = new Date().getFullYear();
    const month = String(new Date().getMonth() + 1).padStart(2, "0");
    return `${prefix}-${year}-${month}-${String(sequence).padStart(4, "0")}`;
  }

  async getRGPDInfo(): Promise<{
    loi: string;
    dataProtectionOfficer: boolean;
    consentRequired: boolean;
  }> {
    return {
      loi: "Loi n° 2019-872 du 20 mai 2019 relative à la protection des données à caractère personnel (Côte d'Ivoire)",
      dataProtectionOfficer: false,
      consentRequired: true,
    };
  }

  async getOHADAInfo(): Promise<string> {
    return "Les opérations commerciales sont régies par le Code des Marchandises (OHADA) et le Code des Obligations et des Contractes (OHADA). Les factures doivent mentionner le numéro de TVA et respecter les règles de comptabilité (SYSCOHADA).";
  }

  async getRetractionPolicy(): Promise<{
    days: number;
    exceptions: string[];
  }> {
    return {
      days: 14,
      exceptions: ["Produits d'hygiène ouverts", "Produits personnalisés", "Biens périssables"],
    };
  }
}