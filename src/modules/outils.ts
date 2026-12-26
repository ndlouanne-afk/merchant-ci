import type { Module, ModuleContext, Order } from "../core/types.js";
import type { Expense, PaymentMethod } from "../core/types.js";
import Handlebars from "handlebars";
import PDFDocument from "pdfkit";
import { writeFile, mkdir } from "node:fs/promises";
import { join } from "node:path";

export interface InvoiceOptions {
  order?: Order;
  clientName: string;
  clientAddress?: string;
  clientPhone?: string;
  items: Array<{ description: string; quantity: number; unitPrice: number; total: number }>;
  subtotal: number;
  tax: number;
  total: number;
  paymentMethod?: PaymentMethod;
  notes?: string;
  numero: string;
  date?: Date;
}

export class OutilsModule implements Module {
  name = "outils";
  version = "1.0.0";

  private ctx!: ModuleContext;
  private templates: Record<string, string> = {};
  private outputDir = "documents";

  async init(context: ModuleContext): Promise<void> {
    this.ctx = context;
    await mkdir(this.outputDir, { recursive: true });
  }

  private formatFCFA(amount: number): string {
    return new Intl.NumberFormat("fr-CI", { style: "currency", currency: "XOF", maximumFractionDigits: 0 }).format(amount);
  }

  private invoiceTemplate(): string {
    return `<div class="invoice">
      <h1>FACTURE N° {{numero}}</h1>
      <p>Date : {{date}}</p>
      <p>Client : {{clientName}}</p>
      {{#if clientAddress}}<p>Adresse : {{clientAddress}}</p>{{/if}}
      {{#if clientPhone}}<p>Tél : {{clientPhone}}</p>{{/if}}
      <table class="items">
        <thead><tr><th>Description</th><th>Qté</th><th>Prix unitaire</th><th>Total</th></tr></thead>
        <tbody>
        {{#each items}}
          <tr><td>{{description}}</td><td>{{quantity}}</td><td>{{unitPrice}}</td><td>{{total}}</td></tr>
        {{/each}}
        </tbody>
      </table>
      <p>Sous-total : {{subtotal}}</p>
      <p>TVA : {{tax}}</p>
      <p><b>Total : {{total}}</b></p>
      {{#if paymentMethod}}<p>Paiement : {{paymentMethod}}</p>{{/if}}
      {{#if notes}}<p>Notes : {{notes}}</p>{{/if}}
    </div>`;
  }

  private getHandlebarsInstance(): Handlebars.TemplateDelegate {
    if (!this.templates.invoice) {
      this.templates.invoice = this.invoiceTemplate();
    }
    return Handlebars.compile(this.templates.invoice);
  }

  async generateInvoiceHTML(options: InvoiceOptions): Promise<string> {
    const compile = this.getHandlebarsInstance();
    const data = {
      ...options,
      date: new Date(options.date ?? new Date()).toLocaleDateString("fr-CI"),
      subtotal: this.formatFCFA(options.subtotal),
      tax: this.formatFCFA(options.tax),
      total: this.formatFCFA(options.total),
      items: options.items.map((i) => ({ ...i, unitPrice: this.formatFCFA(i.unitPrice), total: this.formatFCFA(i.total) })),
      paymentMethod: options.paymentMethod ?? "Non spécifié",
    };
    return compile(data);
  }

  async generateInvoicePDF(options: InvoiceOptions): Promise<string> {
    const filePath = join(this.outputDir, `facture-${options.numero}.pdf`);
    const doc = new PDFDocument({ size: "A4", margin: 50 });
    const chunks: Buffer[] = [];
    doc.on("data", (chunk) => chunks.push(chunk));
    const done = new Promise<void>((resolve, reject) => {
      doc.on("end", resolve);
      doc.on("error", reject);
    });

    doc.fontSize(20).text("FACTURE", { align: "center" });
    doc.moveDown();
    doc.fontSize(12).text(`N° ${options.numero}`);
    doc.text(`Date : ${new Date(options.date ?? new Date()).toLocaleDateString("fr-CI")}`);
    doc.text(`Client : ${options.clientName}`);
    if (options.clientAddress) doc.text(`Adresse : ${options.clientAddress}`);
    if (options.clientPhone) doc.text(`Tél : ${options.clientPhone}`);
    doc.moveDown();

    doc.fontSize(12).text("Détail des articles");
    doc.moveDown();
    let y = doc.y;
    for (const item of options.items) {
      doc.text(`${item.description} - Qté: ${item.quantity} - PU: ${this.formatFCFA(item.unitPrice)} - Total: ${this.formatFCFA(item.total)}`);
    }
    doc.moveDown();
    doc.text(`Sous-total : ${this.formatFCFA(options.subtotal)}`);
    doc.text(`TVA : ${this.formatFCFA(options.tax)}`);
    doc.fontSize(14).text(`TOTAL : ${this.formatFCFA(options.total)}`, { continued: false });
    if (options.paymentMethod) doc.text(`Paiement : ${options.paymentMethod}`);
    if (options.notes) doc.text(`Notes : ${options.notes}`);

    doc.end();
    await done;
    await writeFile(filePath, Buffer.concat(chunks));
    return filePath;
  }

  async generateDevisHTML(clientName: string, items: Array<{ description: string; quantity: number; unitPrice: number }>, total: number, numero: string): Promise<string> {
    const compile = Handlebars.compile(this.invoiceTemplate());
    const data = {
      numero,
      date: new Date().toLocaleDateString("fr-CI"),
      clientName,
      items: items.map((i) => ({ ...i, unitPrice: this.formatFCFA(i.unitPrice), total: this.formatFCFA(i.quantity * i.unitPrice) })),
      subtotal: this.formatFCFA(total),
      tax: "0",
      total: this.formatFCFA(total),
      paymentMethod: "Devis",
    };
    return compile(data);
  }

  async generateRelanceMessage(order: Order, delayDays: number = 3): Promise<string> {
    const daysSince = Math.floor((Date.now() - new Date(order.createdAt).getTime()) / 86400000);
    if (daysSince < delayDays) return "";
    const name = order.customerName?.split(" ")[0] ?? "Client";
    return `Bonjour ${name}, nous espérons que tout va bien ! Vous avez une commande (${order.id}) en attente de confirmation. Dites-nous si vous souhaitez la finaliser ou l'annuler.`;
  }

  async generateCaisseSummary(date: Date): Promise<{
    totalCashIn: number;
    totalCashOut: number;
    net: number;
    count: number;
  }> {
    const start = new Date(date); start.setHours(0, 0, 0, 0);
    const end = new Date(date); end.setHours(23, 59, 59, 999);
    const entries = await this.ctx.db.cashFlow.findAll({ dateFrom: start, dateTo: end });
    let inSum = 0;
    let outSum = 0;
    for (const e of entries) {
      if (e.type === "income") inSum += e.amount;
      else outSum += e.amount;
    }
    return { totalCashIn: inSum, totalCashOut: outSum, net: inSum - outSum, count: entries.length };
  }

  async checkDuplicateInvoice(numero: string): Promise<boolean> {
    const files = await this.listDocuments();
    return files.some((f) => f.includes(`facture-${numero}.pdf`));
  }

  async listDocuments(): Promise<string[]> {
    const { readdir } = await import("node:fs/promises");
    try {
      return await readdir(this.outputDir);
    } catch {
      return [];
    }
  }
}