import { isQuoteOnly, parts, type Part } from "./catalog.ts";
import { getSql } from "./db.ts";
import { readStockMap, withSellableStock } from "./inventory.ts";
import { dbProductBySlug, listDbProducts } from "./products.server.ts";
import { quoteCatalog, quotePartBySlug } from "./quote-catalog.ts";
import { isLiveStore } from "./store-mode.ts";

function overlayQuote(part: Part): Part {
  if (!isQuoteOnly(part)) return part;
  return { ...part, quoteOnly: true, price: 0, stock: 0 };
}

function mergeCatalog(custom: Part[], includeSamples: boolean, stock: Awaited<ReturnType<typeof readStockMap>>): Part[] {
  const takenSlug = new Set(custom.map((part) => part.slug));
  const takenSku = new Set(custom.map((part) => part.sku.toLowerCase()));
  const listed = custom.map((part) => overlayQuote(isQuoteOnly(part) ? part : withSellableStock(part, stock[part.slug])));
  const quotes = quoteCatalog
    .filter((part) => !takenSlug.has(part.slug) && !takenSku.has(part.sku.toLowerCase()))
    .map((part) => overlayQuote(part));
  if (!includeSamples) return [...listed, ...quotes];
  const samples = parts
    .filter((part) => !takenSlug.has(part.slug) && !takenSku.has(part.sku.toLowerCase()))
    .map((part) => withSellableStock(part, stock[part.slug]));
  return [...listed, ...quotes, ...samples];
}

export async function listStorefrontParts(): Promise<Part[]> {
  const sql = await getSql();
  const stock = await readStockMap(sql);
  const custom = await listDbProducts(sql);
  return mergeCatalog(custom, !isLiveStore(), stock);
}

export async function storefrontPart(slug: string): Promise<Part | null> {
  const sql = await getSql();
  const stock = await readStockMap(sql);
  const custom = await dbProductBySlug(sql, slug);
  if (custom) {
    return overlayQuote(isQuoteOnly(custom) ? custom : withSellableStock(custom, stock[custom.slug]));
  }
  const quote = quotePartBySlug(slug);
  if (quote) return overlayQuote(quote);
  if (isLiveStore()) return null;
  const sample = parts.find((part) => part.slug === slug);
  return sample ? withSellableStock(sample, stock[sample.slug]) : null;
}
