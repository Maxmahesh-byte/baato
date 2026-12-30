import { categories, type Part } from "./catalog.ts";
import { matchingVehicles, partMatchesQuery, searchHint } from "./part-search.ts";

export const CATALOG_PAGE_SIZE = 24;

export function paginate<T>(items: T[], page: number, size = CATALOG_PAGE_SIZE) {
  const pages = Math.max(1, Math.ceil(items.length / size));
  const current = Math.min(Math.max(1, page), pages);
  const start = (current - 1) * size;
  return { page: current, pages, slice: items.slice(start, start + size), total: items.length };
}

export type CatalogSearch = {
  q?: string;
  vehicle?: string;
  cat?: string;
  page?: string;
};

export type CatalogPageResult = {
  parts: Part[];
  total: number;
  page: number;
  pages: number;
  hint: string | null;
  vehicleHits: { slug: string; name: string }[];
  q?: string;
  vehicle?: string;
  cat?: string;
};

/** Cards only need listing fields. Full descriptions stay on the part page. */
export function listingPart(part: Part): Part {
  return {
    slug: part.slug,
    sku: part.sku,
    name: part.name,
    category: part.category,
    vehicles: part.vehicles,
    price: part.price,
    stock: part.stock,
    quality: part.quality,
    image: part.image,
    lead: part.lead,
    body: "",
    specs: [],
    eta: "",
    quoteOnly: part.quoteOnly,
  };
}

function searchText(value: unknown): string {
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  if (typeof value !== "string") return "";
  return value.trim().replace(/^"+|"+$/g, "");
}

export function parseCatalogSearch(search: Record<string, unknown> | CatalogSearch): CatalogSearch {
  const q = searchText(search.q).replace(/\s+/g, " ");
  const vehicle = searchText(search.vehicle);
  const cat = searchText(search.cat);
  const page = searchText(search.page);
  return {
    q: q || undefined,
    vehicle: vehicle || undefined,
    cat: cat || undefined,
    page: page || undefined,
  };
}

export function filterCatalog(parts: Part[], search: CatalogSearch): Part[] {
  const query = (search.q ?? "").trim();
  const vehicle = search.vehicle && search.vehicle !== "all" ? search.vehicle : undefined;
  const cat = search.cat;
  return parts.filter((part) => {
    if (vehicle && !part.vehicles.includes(vehicle)) return false;
    if (cat && part.category !== cat) return false;
    if (!query) return true;
    return partMatchesQuery(part, query);
  });
}

export function catalogPage(parts: Part[], search: CatalogSearch): CatalogPageResult {
  const parsed = parseCatalogSearch(search);
  const matched = filterCatalog(parts, parsed);
  const paged = paginate(matched, Number(parsed.page) || 1);
  const query = parsed.q ?? "";
  return {
    parts: paged.slice.map(listingPart),
    total: matched.length,
    page: paged.page,
    pages: paged.pages,
    hint: query ? searchHint(query) : null,
    vehicleHits: query
      ? matchingVehicles(query).map((vehicle) => ({ slug: vehicle.slug, name: vehicle.name }))
      : [],
    q: parsed.q,
    vehicle: parsed.vehicle,
    cat: parsed.cat,
  };
}

export function relatedListings(catalog: Part[], part: Part): { items: Part[]; siblings: Part[] } {
  return {
    items: catalog
      .filter((item) => item.slug !== part.slug && item.category === part.category)
      .slice(0, 3)
      .map(listingPart),
    siblings: catalog
      .filter(
        (item) => item.slug !== part.slug && item.vehicles.some((id) => part.vehicles.includes(id)),
      )
      .slice(0, 4)
      .map(listingPart),
  };
}

export function pageSlice(parts: Part[], page?: string): { parts: Part[]; page: number; pages: number; total: number } {
  const paged = paginate(parts, Number(page) || 1);
  return {
    parts: paged.slice.map(listingPart),
    page: paged.page,
    pages: paged.pages,
    total: parts.length,
  };
}

export function catalogCategoryName(slug?: string): string | undefined {
  return slug ? categories.find((category) => category.slug === slug)?.name : undefined;
}
