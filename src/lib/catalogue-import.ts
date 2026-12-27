import { parts, type Part } from "./catalog.ts";
import { upsertInventory } from "./inventory.ts";
import type { TaggedSql } from "./sql-tag.ts";

export type CatalogueRow = {
  sku: string;
  stock: number;
  available: boolean;
  name?: string;
  category?: string;
  vehicles?: string;
  description?: string;
  costRupees?: number;
  priceRupees?: number;
};

const bySku = new Map(parts.map((part) => [part.sku.toLowerCase(), part]));

export function partBySku(sku: string): Part | undefined {
  return bySku.get(sku.trim().toLowerCase());
}

function parseCsv(input: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  const text = input.replace(/^\uFEFF/, "");
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    if (quoted) {
      if (char === '"') {
        if (text[i + 1] === '"') {
          cell += '"';
          i += 1;
        } else quoted = false;
      } else cell += char;
    } else if (char === '"') quoted = true;
    else if (char === ",") {
      row.push(cell);
      cell = "";
    } else if (char === "\n" || char === "\r") {
      if (char === "\r" && text[i + 1] === "\n") i += 1;
      row.push(cell);
      cell = "";
      if (row.some((value) => value.trim())) rows.push(row);
      row = [];
    } else cell += char;
  }
  if (cell.length || row.length) {
    row.push(cell);
    if (row.some((value) => value.trim())) rows.push(row);
  }
  return rows;
}

export function parseCatalogueCsv(
  csv: string,
): { ok: true; rows: CatalogueRow[]; ignoredPrice: boolean } | { ok: false; error: string } {
  const table = parseCsv(csv.trim());
  if (table.length < 2) return { ok: false, error: "The file needs a header row and at least one part." };
  const header = table[0].map((cell) => cell.trim().toLowerCase());
  const index = (name: string) => header.indexOf(name);
  if (index("sku") < 0) return { ok: false, error: "Missing column: sku" };
  if (index("stock") < 0) {
    return {
      ok: false,
      error: "Missing column: stock. Prices are not imported — checkout uses the catalog price.",
    };
  }
  const creating = index("category") >= 0 && (index("vehicles") >= 0 || index("vehicle") >= 0);
  const ignoredPrice = !creating && (index("price_npr") >= 0 || index("price") >= 0);
  const rows: CatalogueRow[] = [];
  const seen = new Set<string>();
  const errors: string[] = [];
  table.slice(1).forEach((cells, offset) => {
    const line = offset + 2;
    const get = (name: string) => (index(name) >= 0 ? (cells[index(name)] ?? "").trim() : "");
    const sku = get("sku");
    if (!sku) {
      errors.push(`Line ${line}: sku is required.`);
      return;
    }
    const key = sku.toLowerCase();
    if (seen.has(key)) {
      errors.push(`Line ${line}: duplicate sku ${sku}.`);
      return;
    }
    seen.add(key);
    const stock = Number(get("stock"));
    if (!Number.isInteger(stock) || stock < 0 || stock > 100000) {
      errors.push(`Line ${line}: stock must be a whole number from 0 to 100000.`);
      return;
    }
    const availableRaw = get("available").toLowerCase();
    const available = availableRaw
      ? availableRaw === "true" || availableRaw === "1" || availableRaw === "yes"
      : stock > 0;
    if (!creating) {
      rows.push({ sku, stock, available });
      return;
    }
    const name = get("name");
    const category = get("category");
    const vehicles = get("vehicles") || get("vehicle");
    const description = get("description");
    const costRaw = get("cost_npr") || get("cost");
    const priceRaw = get("price_npr") || get("price");
    if (!name || !category || !vehicles) {
      errors.push(`Line ${line}: name, category, and vehicles are required for a new product.`);
      return;
    }
    if (!costRaw && !priceRaw) {
      errors.push(`Line ${line}: enter cost_npr or price_npr.`);
      return;
    }
    rows.push({
      sku,
      stock,
      available,
      name,
      category,
      vehicles,
      description,
      costRupees: costRaw ? Number(costRaw) : undefined,
      priceRupees: priceRaw ? Number(priceRaw) : undefined,
    });
  });
  if (errors.length) return { ok: false, error: errors.slice(0, 8).join(" ") };
  if (!rows.length) return { ok: false, error: "No parts to import." };
  return { ok: true, rows, ignoredPrice };
}

export async function applyCatalogueRows(
  sql: TaggedSql,
  rows: CatalogueRow[],
): Promise<{ updated: string[]; skipped: string[] }> {
  const updated: string[] = [];
  const skipped: string[] = [];
  for (const row of rows) {
    if (row.name && row.category && row.vehicles) {
      const { parseProductInput, saveProduct } = await import("./products.server.ts");
      const parsed = parseProductInput({
        name: row.name,
        sku: row.sku,
        category: row.category,
        vehicles: row.vehicles,
        description: row.description ?? row.name,
        stock: row.stock,
        available: row.available,
        costRupees: row.costRupees,
        priceRupees: row.priceRupees,
      });
      if (!parsed.ok) {
        skipped.push(row.sku);
        continue;
      }
      await saveProduct(sql, parsed.value);
      updated.push(row.sku);
      continue;
    }
    const part = partBySku(row.sku);
    if (!part) {
      skipped.push(row.sku);
      continue;
    }
    await upsertInventory(sql, part.slug, row.stock, row.available);
    updated.push(part.sku);
  }
  return { updated, skipped };
}
