import { parts, type Part } from "./catalog.ts";
import { getSql } from "./db.ts";
import { readStockMap, withSellableStock } from "./inventory.ts";
import { dbProductBySlug, listDbProducts } from "./products.server.ts";
import { isLiveStore } from "./store-mode.ts";

export async function listStorefrontParts(): Promise<Part[]> {
  const sql = await getSql();
  const stock = await readStockMap(sql);
  const custom = await listDbProducts(sql);
  if (isLiveStore()) return custom.map((part) => withSellableStock(part, stock[part.slug]));
  const customSlugs = new Set(custom.map((part) => part.slug));
  const samples = parts
    .filter((part) => !customSlugs.has(part.slug))
    .map((part) => withSellableStock(part, stock[part.slug]));
  return [...custom.map((part) => withSellableStock(part, stock[part.slug])), ...samples];
}

export async function storefrontPart(slug: string): Promise<Part | null> {
  const sql = await getSql();
  const stock = await readStockMap(sql);
  const custom = await dbProductBySlug(sql, slug);
  if (custom) return withSellableStock(custom, stock[custom.slug]);
  if (isLiveStore()) return null;
  const sample = parts.find((part) => part.slug === slug);
  return sample ? withSellableStock(sample, stock[sample.slug]) : null;
}
