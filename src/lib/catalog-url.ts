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

function currentQuery(url: URL): string {
  return url.searchParams.toString();
}

export function catalogUrlNeedsRedirect(url: URL): string | null {
  if (url.pathname !== "/parts") return null;
  const canonical = canonicalCatalogSearch(url.searchParams);
  if (canonical === currentQuery(url)) return null;
  return canonical ? `/parts?${canonical}` : "/parts";
}

export function listingSearch(url: URL): string | null {
  if (url.pathname === "/parts") return catalogUrlNeedsRedirect(url);
  const listingPath =
    /^\/(category|vehicles)\/[^/]+$/.test(url.pathname) || /^\/parts\/[^/]+$/.test(url.pathname);
  if (!listingPath) return null;
  const keys = [...url.searchParams.keys()];
  if (keys.length === 0) return null;
  const page = Number(String(url.searchParams.get("page") ?? "").replace(/^"+|"+$/g, ""));
  const canonical =
    keys.length === 1 && keys[0] === "page" && Number.isInteger(page) && page > 1
      ? `${url.pathname}?page=${page}`
      : url.pathname;
  return canonical === `${url.pathname}${url.search}` ? null : canonical;
}
