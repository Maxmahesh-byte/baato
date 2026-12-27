import { categories, parts, vehicleBySlug, type Part } from "./catalog.ts";
import { upsertInventory } from "./inventory.ts";
import { quotePartBySku } from "./quote-catalog.ts";
import type { TaggedSql } from "./sql-tag.ts";

export type CatalogueMode = "unpriced" | "prices" | "priced" | "stock";

export type CatalogueRow = {
  line: number;
  sku: string;
  slug?: string;
  stock: number;
  available: boolean;
  name?: string;
  category?: string;
  vehicles?: string;
  description?: string;
  costRupees?: number;
  priceRupees?: number;
  blankPrice: boolean;
};

export type CataloguePreviewRow = {
  line: number;
  sku: string;
  action: "create" | "update-price" | "update-listing" | "skip" | "error";
  detail: string;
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

export const CSV_TEMPLATES: Record<Exclude<CatalogueMode, "stock">, string> = {
  unpriced:
    "sku,name,category,vehicles,description,stock\nNAW-FRONT-PADS-PULSAR-150,Bajaj Pulsar 150 front brake pads,brakes,bajaj-pulsar-150,Front pads listed for the Pulsar 150.,0\n",
  prices: "sku,cost_npr\nNAW-FRONT-PADS-PULSAR-150,850\n",
  priced:
    "sku,name,category,vehicles,description,stock,cost_npr\nNAW-OIL-FILTER-ALTO,Suzuki Alto oil filter,filters,suzuki-alto,Oil filter listed for the Alto.,4,320\n",
};

export function catalogToCsv(
  rows: {
    sku: string;
    slug: string;
    name: string;
    category: string;
    vehicles: string[];
    description: string;
    stock: number;
    available: boolean;
    costPaisa: number | null;
    pricePaisa: number | null;
  }[],
): string {
  const header = "sku,slug,name,category,vehicles,description,stock,available,cost_npr,price_npr";
  const lines = rows.map((row) =>
    [
      row.sku,
      row.slug,
      row.name,
      row.category,
      row.vehicles.join("|"),
      row.description,
      String(row.stock),
      row.available ? "true" : "false",
      row.costPaisa == null ? "" : String(Math.round(row.costPaisa / 100)),
      row.pricePaisa == null ? "" : String(Math.round(row.pricePaisa / 100)),
    ]
      .map(csvCell)
      .join(","),
  );
  return [header, ...lines].join("\n") + "\n";
}

function csvCell(value: string): string {
  if (/[",\n]/.test(value)) return `"${value.replace(/"/g, '""')}"`;
  return value;
}

function detectMode(header: string[], requested?: string): CatalogueMode {
  if (requested === "unpriced" || requested === "prices" || requested === "priced" || requested === "stock") {
    return requested;
  }
  const has = (name: string) => header.includes(name);
  const creating = has("category") && (has("vehicles") || has("vehicle")) && has("name");
  const hasPrice = has("cost_npr") || has("cost") || has("price_npr") || has("price");
  if (creating && hasPrice) return "priced";
  if (creating) return "unpriced";
  return "stock";
}

export function parseCatalogueCsv(
  csv: string,
  mode?: string,
):
  | { ok: true; mode: CatalogueMode; rows: CatalogueRow[]; ignoredPrice: boolean; errors: string[] }
  | { ok: false; error: string; errors: string[] } {
  const table = parseCsv(csv.trim());
  if (table.length < 2) {
    return { ok: false, error: "The file needs a header row and at least one part.", errors: [] };
  }
  const header = table[0].map((cell) => cell.trim().toLowerCase());
  const index = (name: string) => header.indexOf(name);
  if (index("sku") < 0) return { ok: false, error: "Missing column: sku", errors: ["Missing column: sku"] };
  const resolved = detectMode(header, mode);
  if (resolved === "stock" && index("stock") < 0) {
    return {
      ok: false,
      error: "Missing column: stock. Prices are not imported — checkout uses the catalog price.",
      errors: ["Missing column: stock."],
    };
  }
  const ignoredPrice = resolved === "stock" && (index("price_npr") >= 0 || index("price") >= 0);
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
    if (!/^[A-Za-z0-9][A-Za-z0-9._-]{1,39}$/.test(sku)) {
      errors.push(`Line ${line}: sku ${sku} is not valid.`);
      return;
    }
    const key = sku.toLowerCase();
    if (seen.has(key)) {
      errors.push(`Line ${line}: duplicate sku ${sku}.`);
      return;
    }
    seen.add(key);
    const stockRaw = get("stock");
    const stock = stockRaw === "" ? 0 : Number(stockRaw);
    if (resolved !== "prices" && (!Number.isInteger(stock) || stock < 0 || stock > 100000)) {
      errors.push(`Line ${line}: stock must be a whole number from 0 to 100000.`);
      return;
    }
    const availableRaw = get("available").toLowerCase();
    const available = availableRaw
      ? availableRaw === "true" || availableRaw === "1" || availableRaw === "yes"
      : stock > 0;
    const costRaw = get("cost_npr") || get("cost");
    const priceRaw = get("price_npr") || get("price");
    const blankPrice = !costRaw && !priceRaw;
    if (resolved === "stock") {
      rows.push({ line, sku, stock, available, blankPrice: true });
      return;
    }
    if (resolved === "prices") {
      if (!blankPrice) {
        const cost = costRaw ? Number(costRaw) : undefined;
        const price = priceRaw ? Number(priceRaw) : undefined;
        if (cost != null && (!Number.isFinite(cost) || cost <= 0)) {
          errors.push(`Line ${line}: cost_npr must be a positive number.`);
          return;
        }
        if (price != null && (!Number.isFinite(price) || price <= 0)) {
          errors.push(`Line ${line}: price_npr must be a positive number.`);
          return;
        }
        rows.push({
          line,
          sku,
          slug: get("slug") || undefined,
          stock: 0,
          available: true,
          costRupees: cost,
          priceRupees: price,
          blankPrice: false,
        });
        return;
      }
      rows.push({
        line,
        sku,
        slug: get("slug") || undefined,
        stock: 0,
        available: true,
        blankPrice: true,
      });
      return;
    }
    const name = get("name");
    const category = get("category");
    const vehicles = get("vehicles") || get("vehicle");
    const description = get("description");
    if (!name || !category || !vehicles) {
      errors.push(`Line ${line}: name, category, and vehicles are required.`);
      return;
    }
    if (!categories.some((item) => item.slug === category)) {
      errors.push(`Line ${line}: unknown category ${category}.`);
      return;
    }
    const vehicleIds = vehicles.split(/[|,]/).map((item) => item.trim()).filter(Boolean);
    if (!vehicleIds.length || vehicleIds.some((id) => !vehicleBySlug(id))) {
      errors.push(`Line ${line}: vehicles must be known vehicle slugs.`);
      return;
    }
    if (resolved === "priced" && blankPrice) {
      errors.push(`Line ${line}: enter cost_npr or price_npr.`);
      return;
    }
    if (resolved === "unpriced" && !blankPrice) {
      errors.push(`Line ${line}: leave cost_npr and price_npr blank for an unpriced listing.`);
      return;
    }
    const cost = costRaw ? Number(costRaw) : undefined;
    const price = priceRaw ? Number(priceRaw) : undefined;
    if (cost != null && (!Number.isFinite(cost) || cost <= 0)) {
      errors.push(`Line ${line}: cost_npr must be a positive number.`);
      return;
    }
    if (price != null && (!Number.isFinite(price) || price <= 0)) {
      errors.push(`Line ${line}: price_npr must be a positive number.`);
      return;
    }
    rows.push({
      line,
      sku,
      slug: get("slug") || undefined,
      stock,
      available: resolved === "unpriced" ? false : available,
      name,
      category,
      vehicles: vehicleIds.join(","),
      description,
      costRupees: cost,
      priceRupees: price,
      blankPrice,
    });
  });
  if (errors.length) return { ok: false, error: errors.slice(0, 8).join(" "), errors };
  if (!rows.length) return { ok: false, error: "No parts to import.", errors: ["No parts to import."] };
  return { ok: true, mode: resolved, rows, ignoredPrice, errors: [] };
}

async function knownSku(
  sql: TaggedSql,
  sku: string,
): Promise<{ slug: string; sku: string; priced: boolean } | null> {
  try {
    const rows = await sql<{ slug: string; sku: string; price_paisa: unknown }>`
      select slug, sku, price_paisa from products where lower(sku) = ${sku.trim().toLowerCase()}
    `;
    if (rows[0]) {
      const price = rows[0].price_paisa == null ? 0 : Number(rows[0].price_paisa);
      return { slug: rows[0].slug, sku: rows[0].sku, priced: price > 0 };
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (!/products/i.test(message)) throw error;
  }
  const catalog = quotePartBySku(sku);
  if (catalog) return { slug: catalog.slug, sku: catalog.sku, priced: false };
  const sample = partBySku(sku);
  if (sample) return { slug: sample.slug, sku: sample.sku, priced: sample.price > 0 };
  return null;
}

export async function previewCatalogueRows(
  sql: TaggedSql,
  mode: CatalogueMode,
  rows: CatalogueRow[],
): Promise<{ rows: CataloguePreviewRow[]; errors: string[] }> {
  const preview: CataloguePreviewRow[] = [];
  const errors: string[] = [];
  for (const row of rows) {
    const known = await knownSku(sql, row.sku);
    if (mode === "stock") {
      if (!known) {
        preview.push({ line: row.line, sku: row.sku, action: "error", detail: "Unknown SKU." });
        errors.push(`Line ${row.line}: unknown sku ${row.sku}.`);
      } else {
        preview.push({
          line: row.line,
          sku: row.sku,
          action: "update-listing",
          detail: `Stock will be set to ${row.stock}. Price stays the same.`,
        });
      }
      continue;
    }
    if (mode === "prices") {
      if (!known) {
        preview.push({ line: row.line, sku: row.sku, action: "error", detail: "Unknown SKU. Price files only update existing parts." });
        errors.push(`Line ${row.line}: unknown sku ${row.sku}.`);
        continue;
      }
      if (row.blankPrice) {
        preview.push({
          line: row.line,
          sku: row.sku,
          action: "skip",
          detail: "Blank price. The existing price stays unchanged.",
        });
        continue;
      }
      preview.push({
        line: row.line,
        sku: row.sku,
        action: "update-price",
        detail: known.priced
          ? "Existing listing keeps its URL. Selling price becomes supplier cost plus 20 percent."
          : "Same listing and URL. The part becomes purchasable at supplier cost plus 20 percent.",
      });
      continue;
    }
    if (known) {
      if (mode === "unpriced" && known.priced) {
        preview.push({
          line: row.line,
          sku: row.sku,
          action: "skip",
          detail: "This SKU already has a price. The unpriced file will not overwrite it.",
        });
        continue;
      }
      preview.push({
        line: row.line,
        sku: row.sku,
        action: "skip",
        detail: "This SKU already exists. Repeated uploads do not create a second listing.",
      });
      continue;
    }
    preview.push({
      line: row.line,
      sku: row.sku,
      action: "create",
      detail:
        mode === "unpriced"
          ? "New quote-only listing. Customers can ask for a price. It cannot be ordered yet."
          : "New priced listing. Selling price is supplier cost plus 20 percent.",
    });
  }
  return { rows: preview, errors };
}

export async function applyCatalogueRows(
  sql: TaggedSql,
  rows: CatalogueRow[],
  mode: CatalogueMode = "stock",
): Promise<{ updated: string[]; skipped: string[] }> {
  const updated: string[] = [];
  const skipped: string[] = [];
  const { parseProductInput, saveProduct, applySupplierPrice, insertCatalogListing } = await import(
    "./products.server.ts"
  );
  for (const row of rows) {
    if (mode === "prices") {
      if (row.blankPrice) {
        skipped.push(row.sku);
        continue;
      }
      const saved = await applySupplierPrice(sql, row.sku, row.costRupees, row.priceRupees);
      if (!saved) skipped.push(row.sku);
      else updated.push(row.sku);
      continue;
    }
    if (mode === "unpriced" || mode === "priced") {
      const known = await knownSku(sql, row.sku);
      if (known) {
        skipped.push(row.sku);
        continue;
      }
      if (mode === "unpriced") {
        const catalog = quotePartBySku(row.sku);
        if (catalog) {
          await insertCatalogListing(sql, catalog);
          updated.push(row.sku);
          continue;
        }
      }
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
        quoteOnly: mode === "unpriced",
      });
      if (!parsed.ok) {
        skipped.push(row.sku);
        continue;
      }
      await saveProduct(sql, parsed.value);
      updated.push(row.sku);
      continue;
    }
    try {
      const db = await sql<{ slug: string }>`select slug from products where lower(sku) = ${row.sku.trim().toLowerCase()}`;
      if (db[0]) {
        await upsertInventory(sql, db[0].slug, row.stock, row.available);
        updated.push(row.sku);
        continue;
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      if (!/products/i.test(message)) throw error;
    }
    const catalog = quotePartBySku(row.sku);
    if (catalog) {
      await insertCatalogListing(sql, catalog);
      skipped.push(row.sku);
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
