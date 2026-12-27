import { categories, isQuoteOnly, partBySlug, vehicleBySlug, vehicleName, type Part } from "./catalog.ts";
import { upsertInventory } from "./inventory.ts";
import { costPaisaFromSelling, rupeesToPaisa, sellingPaisaFromCost } from "./product-price.ts";
import { quoteCatalog, quotePartBySku, quotePartBySlug } from "./quote-catalog.ts";
import { isLiveStore } from "./store-mode.ts";
import type { TaggedSql } from "./sql-tag.ts";

export type AdminProduct = {
  slug: string;
  sku: string;
  name: string;
  category: string;
  vehicles: string[];
  description: string;
  costPaisa: number | null;
  pricePaisa: number | null;
  stock: number;
  available: boolean;
  quoteOnly: boolean;
  source: "desk" | "catalog";
};

type ProductRow = {
  slug: string;
  sku: string;
  name: string;
  category: string;
  vehicles: unknown;
  description: string;
  cost_paisa: unknown;
  price_paisa: unknown;
  image: string;
  stock: unknown;
  available: unknown;
};

function asInt(value: unknown): number {
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? Math.trunc(n) : 0;
}

function asBool(value: unknown): boolean {
  return value === true || value === "t" || value === "true" || value === 1;
}

function asVehicles(value: unknown): string[] {
  if (Array.isArray(value)) return value.filter((item): item is string => typeof item === "string");
  if (typeof value === "string") {
    const trimmed = value.replace(/^{|}$/g, "");
    if (!trimmed) return [];
    return trimmed.split(",").map((item) => item.replace(/^"|"$/g, "").trim()).filter(Boolean);
  }
  return [];
}

function categoryImage(category: string): string {
  return categories.find((item) => item.slug === category)?.image ?? "/media/chain.jpg";
}

export function slugFromName(name: string, sku: string): string {
  const base = `${name} ${sku}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 72);
  return base || "part";
}

function pricePaisaOf(row: ProductRow): number | null {
  if (row.price_paisa == null || row.price_paisa === "") return null;
  const value = asInt(row.price_paisa);
  return value > 0 ? value : null;
}

function toPart(row: ProductRow): Part {
  const vehicles = asVehicles(row.vehicles);
  const pricePaisa = pricePaisaOf(row);
  const quoteOnly = pricePaisa == null;
  return {
    slug: row.slug,
    sku: row.sku,
    name: row.name,
    category: row.category,
    vehicles,
    price: quoteOnly ? 0 : Math.round(pricePaisa / 100),
    stock: quoteOnly ? 0 : asInt(row.stock),
    quality: "Road Spec",
    image: row.image || categoryImage(row.category),
    lead: row.description,
    body: row.description,
    specs: quoteOnly
      ? [
          { label: "Vehicle", value: vehicles.map((id) => vehicleName(id)).join(", ") },
          { label: "Price", value: "Available on request" },
        ]
      : [],
    eta: quoteOnly ? "Price is available on request." : "We confirm the delivery time when you order.",
    quoteOnly,
  };
}

function catalogToAdmin(part: Part): AdminProduct {
  return {
    slug: part.slug,
    sku: part.sku,
    name: part.name,
    category: part.category,
    vehicles: part.vehicles,
    description: part.body || part.lead,
    costPaisa: null,
    pricePaisa: null,
    stock: 0,
    available: false,
    quoteOnly: true,
    source: "catalog",
  };
}

export async function listDbProducts(sql: TaggedSql): Promise<Part[]> {
  const rows = await sql<ProductRow>`
    select p.slug, p.sku, p.name, p.category, p.vehicles, p.description, p.price_paisa, p.image,
           coalesce(i.stock, 0) as stock, coalesce(i.available, false) as available
    from products p
    left join inventory i on i.slug = p.slug
    order by p.name
  `;
  return rows.map(toPart);
}

export async function dbProductBySlug(sql: TaggedSql, slug: string): Promise<Part | null> {
  const rows = await sql<ProductRow>`
    select p.slug, p.sku, p.name, p.category, p.vehicles, p.description, p.price_paisa, p.image,
           coalesce(i.stock, 0) as stock, coalesce(i.available, false) as available
    from products p
    left join inventory i on i.slug = p.slug
    where p.slug = ${slug}
  `;
  return rows[0] ? toPart(rows[0]) : null;
}

export async function dbProductBySku(sql: TaggedSql, sku: string): Promise<AdminProduct | null> {
  const rows = await listAdminProducts(sql);
  return rows.find((row) => row.sku.toLowerCase() === sku.trim().toLowerCase()) ?? null;
}

export async function listAdminProducts(sql: TaggedSql): Promise<AdminProduct[]> {
  const rows = await sql<ProductRow>`
    select p.slug, p.sku, p.name, p.category, p.vehicles, p.description, p.cost_paisa, p.price_paisa, p.image,
           coalesce(i.stock, 0) as stock, coalesce(i.available, false) as available
    from products p
    left join inventory i on i.slug = p.slug
    order by p.name
  `;
  const desk = rows.map((row) => {
    const pricePaisa = pricePaisaOf(row);
    return {
      slug: row.slug,
      sku: row.sku,
      name: row.name,
      category: row.category,
      vehicles: asVehicles(row.vehicles),
      description: row.description,
      costPaisa: row.cost_paisa == null ? null : asInt(row.cost_paisa),
      pricePaisa,
      stock: asInt(row.stock),
      available: asBool(row.available),
      quoteOnly: pricePaisa == null,
      source: "desk" as const,
    };
  });
  const takenSku = new Set(desk.map((row) => row.sku.toLowerCase()));
  const takenSlug = new Set(desk.map((row) => row.slug));
  const catalog = quoteCatalog
    .filter((part) => !takenSku.has(part.sku.toLowerCase()) && !takenSlug.has(part.slug))
    .map(catalogToAdmin);
  return [...desk, ...catalog].sort((a, b) => a.name.localeCompare(b.name));
}

export type ProductInput = {
  name: string;
  sku: string;
  category: string;
  vehicles: string[];
  description: string;
  stock: number;
  available: boolean;
  costRupees?: number;
  priceRupees?: number;
  quoteOnly?: boolean;
  keepPrice?: boolean;
};

export function parseProductInput(input: unknown): { ok: true; value: ProductInput } | { ok: false; error: string } {
  if (!input || typeof input !== "object") return { ok: false, error: "The product is missing." };
  const body = input as Record<string, unknown>;
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const sku = typeof body.sku === "string" ? body.sku.trim() : "";
  const category = typeof body.category === "string" ? body.category.trim() : "";
  const description = typeof body.description === "string" ? body.description.trim() : "";
  if (name.length < 2 || name.length > 120) return { ok: false, error: "Enter the product name." };
  if (!/^[A-Za-z0-9][A-Za-z0-9._-]{1,39}$/.test(sku)) return { ok: false, error: "Enter a SKU." };
  if (!categories.some((item) => item.slug === category)) return { ok: false, error: "Choose a category." };
  const vehicles = Array.isArray(body.vehicles)
    ? body.vehicles.filter((item): item is string => typeof item === "string" && item.trim().length > 0).map((item) => item.trim())
    : typeof body.vehicles === "string"
      ? body.vehicles.split(",").map((item) => item.trim()).filter(Boolean)
      : [];
  if (!vehicles.length) return { ok: false, error: "Name at least one compatible vehicle." };
  const stock = typeof body.stock === "number" ? body.stock : Number(body.stock);
  if (!Number.isInteger(stock) || stock < 0 || stock > 100000) {
    return { ok: false, error: "Stock must be a whole number from 0 to 100000." };
  }
  const costRaw = body.costRupees ?? body.cost;
  const priceRaw = body.priceRupees ?? body.price;
  const cost = costRaw === "" || costRaw == null ? undefined : Number(costRaw);
  const price = priceRaw === "" || priceRaw == null ? undefined : Number(priceRaw);
  const quoteOnly = body.quoteOnly === true || body.quoteOnly === "true";
  const keepPrice = body.keepPrice === true || (cost == null && price == null && !quoteOnly);
  if (!keepPrice && !quoteOnly && cost == null && price == null) {
    return { ok: false, error: "Enter the supplier cost or the selling price." };
  }
  if (cost != null && (!Number.isFinite(cost) || cost <= 0)) return { ok: false, error: "Supplier cost must be a positive number." };
  if (price != null && (!Number.isFinite(price) || price <= 0)) return { ok: false, error: "Selling price must be a positive number." };
  return {
    ok: true,
    value: {
      name,
      sku,
      category,
      vehicles,
      description: description || name,
      stock,
      available: body.available !== false,
      costRupees: cost,
      priceRupees: price,
      quoteOnly: quoteOnly || (cost == null && price == null),
      keepPrice: keepPrice && cost == null && price == null,
    },
  };
}

function pricesFromInput(input: ProductInput): { costPaisa: number | null; pricePaisa: number | null } {
  if (input.costRupees != null) {
    const costPaisa = rupeesToPaisa(input.costRupees);
    return { costPaisa, pricePaisa: sellingPaisaFromCost(costPaisa) };
  }
  if (input.priceRupees != null) {
    const pricePaisa = rupeesToPaisa(input.priceRupees);
    return { costPaisa: costPaisaFromSelling(pricePaisa), pricePaisa };
  }
  return { costPaisa: null, pricePaisa: null };
}

async function existingBySku(sql: TaggedSql, sku: string): Promise<ProductRow | null> {
  const rows = await sql<ProductRow>`
    select p.slug, p.sku, p.name, p.category, p.vehicles, p.description, p.cost_paisa, p.price_paisa, p.image,
           coalesce(i.stock, 0) as stock, coalesce(i.available, false) as available
    from products p
    left join inventory i on i.slug = p.slug
    where lower(p.sku) = ${sku.trim().toLowerCase()}
  `;
  return rows[0] ?? null;
}

function stableSlug(sku: string, name: string, existingSlug?: string): string {
  if (existingSlug) return existingSlug;
  return quotePartBySku(sku)?.slug ?? slugFromName(name, sku);
}

export async function saveProduct(sql: TaggedSql, input: ProductInput): Promise<AdminProduct> {
  const existing = await existingBySku(sql, input.sku);
  const catalog = quotePartBySku(input.sku);
  const slug = stableSlug(input.sku, input.name, existing?.slug ?? catalog?.slug);
  const incoming = pricesFromInput(input);
  const keepPrice = Boolean(input.keepPrice) && incoming.pricePaisa == null;
  const costPaisa = keepPrice
    ? existing?.cost_paisa == null
      ? null
      : asInt(existing.cost_paisa)
    : incoming.costPaisa;
  const pricePaisa = keepPrice ? (existing ? pricePaisaOf(existing) : null) : incoming.pricePaisa;
  const image = existing?.image || catalog?.image || categoryImage(input.category);
  await sql`
    insert into products (slug, sku, name, category, vehicles, description, cost_paisa, price_paisa, image, updated_at)
    values (
      ${slug}, ${input.sku}, ${input.name}, ${input.category}, ${input.vehicles}, ${input.description},
      ${costPaisa}, ${pricePaisa}, ${image}, now()
    )
    on conflict (sku) do update set
      name = excluded.name,
      category = excluded.category,
      vehicles = excluded.vehicles,
      description = excluded.description,
      cost_paisa = excluded.cost_paisa,
      price_paisa = excluded.price_paisa,
      image = excluded.image,
      updated_at = now()
  `;
  const saved = await sql<{ slug: string }>`select slug from products where sku = ${input.sku}`;
  const savedSlug = saved[0]?.slug ?? slug;
  const quoteOnly = pricePaisa == null;
  await upsertInventory(sql, savedSlug, quoteOnly ? 0 : input.stock, quoteOnly ? false : input.available);
  const rows = await listAdminProducts(sql);
  const product = rows.find((row) => row.sku.toLowerCase() === input.sku.toLowerCase());
  if (!product) throw new Error("The product was not saved.");
  return product;
}

/** Insert a catalog listing only when that SKU and slug are still unused. Never overwrites a saved row. */
export async function insertCatalogListing(sql: TaggedSql, part: Part): Promise<"inserted" | "exists"> {
  const bySku = await existingBySku(sql, part.sku);
  if (bySku) return "exists";
  const bySlug = await sql<{ slug: string }>`select slug from products where slug = ${part.slug}`;
  if (bySlug[0]) return "exists";
  await sql`
    insert into products (slug, sku, name, category, vehicles, description, cost_paisa, price_paisa, image, updated_at)
    values (
      ${part.slug}, ${part.sku}, ${part.name}, ${part.category}, ${part.vehicles}, ${part.body || part.lead},
      ${null}, ${null}, ${part.image}, now()
    )
    on conflict (sku) do nothing
  `;
  await upsertInventory(sql, part.slug, 0, false);
  return "inserted";
}

export async function seedQuoteCatalog(sql: TaggedSql): Promise<{ inserted: number; kept: number }> {
  let inserted = 0;
  let kept = 0;
  for (const part of quoteCatalog) {
    const result = await insertCatalogListing(sql, part);
    if (result === "inserted") inserted += 1;
    else kept += 1;
  }
  return { inserted, kept };
}

export async function applySupplierPrice(
  sql: TaggedSql,
  sku: string,
  costRupees?: number,
  priceRupees?: number,
): Promise<AdminProduct | null> {
  const existing = await existingBySku(sql, sku);
  const catalog = quotePartBySku(sku);
  if (!existing && !catalog) return null;
  if (costRupees == null && priceRupees == null) {
    if (existing) {
      const rows = await listAdminProducts(sql);
      return rows.find((row) => row.sku.toLowerCase() === sku.trim().toLowerCase()) ?? null;
    }
    if (catalog) {
      await insertCatalogListing(sql, catalog);
      const rows = await listAdminProducts(sql);
      return rows.find((row) => row.sku.toLowerCase() === sku.trim().toLowerCase()) ?? null;
    }
    return null;
  }
  const base = existing
    ? {
        name: existing.name,
        sku: existing.sku,
        category: existing.category,
        vehicles: asVehicles(existing.vehicles),
        description: existing.description,
        stock: asInt(existing.stock),
        available: asBool(existing.available),
      }
    : {
        name: catalog!.name,
        sku: catalog!.sku,
        category: catalog!.category,
        vehicles: catalog!.vehicles,
        description: catalog!.body || catalog!.lead,
        stock: 0,
        available: true,
      };
  return saveProduct(sql, {
    ...base,
    costRupees,
    priceRupees,
    quoteOnly: false,
    keepPrice: false,
    available: true,
    stock: Math.max(base.stock, 1),
  });
}

export async function checkoutPart(
  sql: TaggedSql,
  slug: string,
): Promise<{ slug: string; sku: string; name: string; pricePaisa: number; stock: number; fitment: string } | null> {
  const db = await sql<{
    slug: string;
    sku: string;
    name: string;
    price_paisa: unknown;
    vehicles: unknown;
    stock: unknown;
    available: unknown;
  }>`
    select p.slug, p.sku, p.name, p.price_paisa, p.vehicles,
           coalesce(i.stock, 0) as stock, coalesce(i.available, false) as available
    from products p
    left join inventory i on i.slug = p.slug
    where p.slug = ${slug}
  `;
  if (db[0]) {
    const pricePaisa = db[0].price_paisa == null ? 0 : asInt(db[0].price_paisa);
    if (!(pricePaisa > 0)) return null;
    const available = asBool(db[0].available);
    return {
      slug: db[0].slug,
      sku: db[0].sku,
      name: db[0].name,
      pricePaisa,
      stock: available ? asInt(db[0].stock) : 0,
      fitment: asVehicles(db[0].vehicles)
        .map((id) => vehicleBySlug(id)?.name ?? id)
        .join(", "),
    };
  }
  if (quotePartBySlug(slug) || isLiveStore()) return null;
  const sample = partBySlug(slug);
  if (!sample || isQuoteOnly(sample)) return null;
  return {
    slug: sample.slug,
    sku: sample.sku,
    name: sample.name,
    pricePaisa: sample.price * 100,
    stock: sample.stock,
    fitment: sample.vehicles.map((id) => vehicleBySlug(id)?.name ?? id).join(", "),
  };
}
