// Utilitaire d'import/export CSV pour les produits
import type { Product } from "../core/types.js";

export interface CsvProductRow {
  name: string;
  category: string;
  purchasePrice: number;
  salePrice: number;
  stock: number;
  minStock: number;
  unit: string;
  barcode?: string;
  tags?: string[];
  isService?: boolean;
  description?: string;
}

export const CSV_HEADER = "name,category,purchasePrice,salePrice,stock,minStock,unit,barcode,tags,isService,description";

export function parseCsv(text: string): CsvProductRow[] {
  const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length === 0) return [];
  const header = lines[0].split(",").map((h) => h.trim().toLowerCase());
  const rows: CsvProductRow[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = parseCsvLine(lines[i]);
    const obj: Record<string, string> = {};
    header.forEach((h, idx) => {
      obj[h] = cols[idx] ?? "";
    });
    rows.push({
      name: obj["name"] ?? "",
      category: obj["category"] ?? "general",
      purchasePrice: Number(obj["purchaseprice"] ?? 0),
      salePrice: Number(obj["saleprice"] ?? 0),
      stock: Number(obj["stock"] ?? 0),
      minStock: Number(obj["minstock"] ?? 5),
      unit: obj["unit"] ?? "pièce",
      barcode: obj["barcode"] || undefined,
      tags: obj["tags"] ? obj["tags"].split(";").map((t) => t.trim()).filter(Boolean) : [],
      isService: obj["isservice"] === "true" || obj["isservice"] === "1",
      description: obj["description"] || undefined,
    });
  }
  return rows;
}

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      result.push(current);
      current = "";
    } else {
      current += ch;
    }
  }
  result.push(current);
  return result.map((v) => v.trim());
}

export function toCsv(products: Product[]): string {
  const lines = [CSV_HEADER];
  for (const p of products) {
    lines.push(
      [
        csvEscape(p.name),
        csvEscape(p.category),
        p.purchasePrice,
        p.salePrice,
        p.stock,
        p.minStock,
        csvEscape(p.unit),
        csvEscape(p.barcode ?? ""),
        csvEscape((p.tags ?? []).join(";")),
        p.isService ? "true" : "false",
        csvEscape(p.description ?? ""),
      ].join(","),
    );
  }
  return lines.join("\n");
}

function csvEscape(value: string): string {
  if (value.includes(",") || value.includes('"') || value.includes("\n")) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function validateRow(row: CsvProductRow): string | null {
  if (!row.name || row.name.trim().length === 0) return "Nom requis";
  if (isNaN(row.purchasePrice) || row.purchasePrice < 0) return "Prix d'achat invalide";
  if (isNaN(row.salePrice) || row.salePrice < 0) return "Prix de vente invalide";
  if (isNaN(row.stock) || row.stock < 0) return "Stock invalide";
  return null;
}