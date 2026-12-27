import { categories, partBySlug, vehicleBySlug, type Part } from "./catalog.ts";
import { upsertInventory } from "./inventory.ts";
import { costPaisaFromSelling, rupeesToPaisa, sellingPaisaFromCost } from "./product-price.ts";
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
  pricePaisa: number;
  stock: number;
  available: boolean;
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

function toPart(row: ProductRow): Part {
  const vehicles = asVehicles(row.vehicles);
  const pricePaisa = asInt(row.price_paisa);
  return {
    slug: row.slug,
    sku: row.sku,
    name: row.name,
    category: row.category,
    vehicles,
    price: Math.round(pricePaisa / 100),
    stock: asInt(row.stock),
    quality: "Road Spec",
    image: row.image || categoryImage(row.category),
    lead: row.description,
    body: row.description,
    specs: [],
    eta: "We confirm the delivery time when you order.",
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

export async function listAdminProducts(sql: TaggedSql): Promise<AdminProduct[]> {
  const rows = await sql<ProductRow>`
    select p.slug, p.sku, p.name, p.category, p.vehicles, p.description, p.cost_paisa, p.price_paisa, p.image,
           coalesce(i.stock, 0) as stock, coalesce(i.available, false) as available
    from products p
    left join inventory i on i.slug = p.slug
    order by p.name
  `;
  return rows.map((row) => ({
    slug: row.slug,
    sku: row.sku,
    name: row.name,
    category: row.category,
    vehicles: asVehicles(row.vehicles),
    description: row.description,
    costPaisa: row.cost_paisa == null ? null : asInt(row.cost_paisa),
    pricePaisa: asInt(row.price_paisa),
    stock: asInt(row.stock),
    available: asBool(row.available),
  }));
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
  if (cost == null && price == null) return { ok: false, error: "Enter the supplier cost or the selling price." };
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
    },
  };
}

function pricesFromInput(input: ProductInput): { costPaisa: number; pricePaisa: number } {
  if (input.costRupees != null) {
    const costPaisa = rupeesToPaisa(input.costRupees);
    return { costPaisa, pricePaisa: sellingPaisaFromCost(costPaisa) };
  }
  const pricePaisa = rupeesToPaisa(input.priceRupees ?? 0);
  return { costPaisa: costPaisaFromSelling(pricePaisa), pricePaisa };
}

export async function saveProduct(sql: TaggedSql, input: ProductInput): Promise<AdminProduct> {
  const slug = slugFromName(input.name, input.sku);
  const prices = pricesFromInput(input);
  const image = categoryImage(input.category);
  await sql`
    insert into products (slug, sku, name, category, vehicles, description, cost_paisa, price_paisa, image, updated_at)
    values (
      ${slug}, ${input.sku}, ${input.name}, ${input.category}, ${input.vehicles}, ${input.description},
      ${prices.costPaisa}, ${prices.pricePaisa}, ${image}, now()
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
  await upsertInventory(sql, savedSlug, input.stock, input.available);
  const rows = await listAdminProducts(sql);
  const product = rows.find((row) => row.sku === input.sku);
  if (!product) throw new Error("The product was not saved.");
  return product;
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
    const available = asBool(db[0].available);
    return {
      slug: db[0].slug,
      sku: db[0].sku,
      name: db[0].name,
      pricePaisa: asInt(db[0].price_paisa),
      stock: available ? asInt(db[0].stock) : 0,
      fitment: asVehicles(db[0].vehicles)
        .map((id) => vehicleBySlug(id)?.name ?? id)
        .join(", "),
    };
  }
  if (isLiveStore()) return null;
  const sample = partBySlug(slug);
  if (!sample) return null;
  return {
    slug: sample.slug,
    sku: sample.sku,
    name: sample.name,
    pricePaisa: sample.price * 100,
    stock: sample.stock,
    fitment: sample.vehicles.map((id) => vehicleBySlug(id)?.name ?? id).join(", "),
  };
}
