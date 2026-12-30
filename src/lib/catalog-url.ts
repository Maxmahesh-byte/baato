import { parseCatalogSearch } from "./catalog-query.ts";

/** Stable catalog query string. Unknown parameters are dropped so cache keys stay small. */
export function canonicalCatalogSearch(search: URLSearchParams): string {
  const parsed = parseCatalogSearch({
    q: search.get("q") ?? undefined,
    vehicle: search.get("vehicle") ?? undefined,
    cat: search.get("cat") ?? undefined,
    page: search.get("page") ?? undefined,
  });
  const next = new URLSearchParams();
  if (parsed.q) next.set("q", parsed.q);
  if (parsed.vehicle) next.set("vehicle", parsed.vehicle);
  if (parsed.cat) next.set("cat", parsed.cat);
  const page = Number(parsed.page);
  if (parsed.page && Number.isInteger(page) && page > 1) next.set("page", String(page));
  return next.toString();
}

/** Campaign and click ids stay on the landing URL. Public HTML ignores them when rendering. */
export function catalogUrlNeedsRedirect(_url: URL): string | null {
  return null;
}

export function listingSearch(_url: URL): string | null {
  return null;
}
