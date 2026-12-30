import { isQuoteOnly, parts, type Part } from "./catalog.ts";
import {
  catalogPage,
  listingPart,
  pageSlice,
  relatedListings,
  type CatalogPageResult,
  type CatalogSearch,
} from "./catalog-query.ts";
import { getSql, requestCatalogSlot } from "./db.ts";
import { readStockMap, withSellableStock } from "./inventory.ts";
import { indexablePartTypes } from "./part-types.ts";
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

async function loadStorefrontParts(): Promise<Part[]> {
  const sql = await getSql();
  const stock = await readStockMap(sql);
  const custom = await listDbProducts(sql);
  return mergeCatalog(custom, !isLiveStore(), stock);
}

export async function listStorefrontParts(): Promise<Part[]> {
  // Reuse the merged catalog only for this request. A longer isolate cache can
  // survive a purge on another isolate and put old prices back into Workers Cache.
  const slot = await requestCatalogSlot();
  if (slot?.catalog) return slot.catalog as Promise<Part[]>;
  const pending = loadStorefrontParts();
  if (slot) slot.catalog = pending;
  return pending;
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

export async function storefrontCatalogPage(search: CatalogSearch): Promise<CatalogPageResult> {
  return catalogPage(await listStorefrontParts(), search);
}

export async function storefrontFeatured(limit = 4): Promise<Part[]> {
  return (await listStorefrontParts()).slice(0, limit).map(listingPart);
}

export async function storefrontCategoryPage(category: string, page?: string) {
  const items = (await listStorefrontParts()).filter((part) => part.category === category);
  return pageSlice(items, page);
}

export async function storefrontVehiclePage(vehicle: string, page?: string) {
  const items = (await listStorefrontParts()).filter((part) => part.vehicles.includes(vehicle));
  const types = indexablePartTypes(items).map((type) => ({ slug: type.slug, name: type.name }));
  return {
    ...pageSlice(items, page),
    links: items.map((part) => ({ slug: part.slug, name: part.name })),
    types,
  };
}

export async function storefrontTypePage(match: (part: Part) => boolean, page?: string) {
  const items = (await listStorefrontParts()).filter(match);
  return {
    ...pageSlice(items, page),
    priced: items.filter((part) => part.price > 0).map((part) => part.price),
    links: items.map((part) => ({
      slug: part.slug,
      name: part.name,
      sku: part.sku,
      price: part.price,
      quoteOnly: part.quoteOnly,
      category: part.category,
      image: part.image,
      lead: part.lead,
      vehicles: part.vehicles,
    })),
  };
}

export async function storefrontRelated(part: Part) {
  return relatedListings(await listStorefrontParts(), part);
}

export async function storefrontPartsBySlugs(slugs: string[]): Promise<Part[]> {
  const wanted = new Set(slugs.filter(Boolean));
  if (!wanted.size) return [];
  return (await listStorefrontParts()).filter((part) => wanted.has(part.slug)).map(listingPart);
}

export async function storefrontIndexableTypes(): Promise<{ slug: string; name: string }[]> {
  return indexablePartTypes(await listStorefrontParts()).map((type) => ({ slug: type.slug, name: type.name }));
}
