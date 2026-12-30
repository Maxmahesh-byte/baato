/**
 * Per-request headers, public HTML cache, and database scope.
 *
 * - workers.dev responses are noindex, including the HTML robots meta.
 * - Public GET HTML can be reused for an hour unless a stock, garage, checkout,
 *   or booking write purges it. Cart, checkout, orders,
 *   admin, and API responses are never stored.
 * - On Workers, Neon reads go over HTTP. A pg pool is opened only when a
 *   transaction needs one, and it is closed at the end of the request.
 */
import {
  cacheControlFor,
  isCacheablePublicGet,
  isWorkersDevHost,
  testRobotsTxt,
} from "../../src/lib/cloudflare-http.ts";
import { withRequestDb } from "../../src/lib/db.ts";
import { withRequestHost } from "../../src/lib/request-host.server.ts";
import { sitemapXml, robotsTxt, indexablePaths } from "../../src/lib/seo.ts";
import { siteOrigin } from "../../src/lib/site.ts";
import { listingSearch } from "../../src/lib/catalog-url.ts";

interface StoreEvent {
  url: URL;
  req: { method: string; headers: Headers };
}

function requestHost(event: StoreEvent): string {
  return (
    event.req.headers.get("x-forwarded-host") ??
    event.req.headers.get("host") ??
    event.url.host
  );
}

function applyStoreHeaders(response: Response, event: StoreEvent): Response {
  const headers = new Headers(response.headers);
  const host = requestHost(event);
  const method = (event.req.method ?? "GET").toUpperCase();
  headers.set("cache-control", cacheControlFor(event.url.pathname, method));
  // Host is not part of the Workers Cache key. Vary keeps workers.dev HTML
  // from being reused on nepalautoworld.com, and the reverse.
  headers.set("vary", "Host");
  if (isWorkersDevHost(host)) {
    headers.set("x-robots-tag", "noindex, nofollow");
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

async function liveSitemapPaths(): Promise<string[]> {
  const { isLiveStore } = await import("../../src/lib/store-mode.ts");
  if (!isLiveStore()) return indexablePaths();
  const { getSql } = await import("../../src/lib/db.ts");
  const { listStorefrontParts } = await import("../../src/lib/storefront.server.ts");
  const { listActiveGarageSummaries } = await import("../../src/lib/garages.server.ts");
  const { partTypes } = await import("../../src/lib/part-types.ts");
  const sql = await getSql();
  const [catalog, garages] = await Promise.all([listStorefrontParts(), listActiveGarageSummaries(sql)]);
  const base = indexablePaths().filter(
    (path) => !path.startsWith("/parts/") && !/^\/garages\/(?!join$)/.test(path),
  );
  const typePaths = partTypes
    .filter((type) => catalog.some((part) => type.match(part)))
    .map((type) => `/parts/${type.slug}`);
  return [
    ...base,
    ...garages.map((garage) => `/garages/${garage.slug}`),
    ...catalog.map((part) => `/parts/${part.slug}`),
    ...typePaths,
  ];
}

async function seoFile(event: StoreEvent): Promise<Response | null> {
  const path = event.url.pathname;
  if (path !== "/robots.txt" && path !== "/sitemap.xml") return null;
  const host = requestHost(event);
  const testHost = isWorkersDevHost(host);
  if (path === "/robots.txt") {
    const body = testHost ? testRobotsTxt() : robotsTxt(siteOrigin());
    return new Response(body, {
      headers: {
        "content-type": "text/plain; charset=utf-8",
        "cache-control": testHost ? "private, no-store" : "public, max-age=3600",
        vary: "Host",
        ...(testHost ? { "x-robots-tag": "noindex, nofollow" } : {}),
      },
    });
  }
  const body = sitemapXml(await liveSitemapPaths(), siteOrigin());
  return new Response(body, {
    headers: {
      "content-type": "application/xml; charset=utf-8",
      "cache-control": testHost ? "private, no-store" : "public, max-age=3600",
      vary: "Host",
      ...(testHost ? { "x-robots-tag": "noindex, nofollow" } : {}),
    },
  });
}

export default async function storeRuntimeMiddleware(
  event: StoreEvent,
  next: () => unknown | Promise<unknown>,
): Promise<unknown> {
  const seo = await withRequestDb(() => seoFile(event));
  if (seo) return seo;

  const method = (event.req.method ?? "GET").toUpperCase();
  if (method === "GET" || method === "HEAD") {
    const canonical = listingSearch(event.url);
    if (canonical) {
      return new Response(null, {
        status: 308,
        headers: {
          location: canonical,
          "cache-control": "public, max-age=0, s-maxage=86400",
          vary: "Host",
        },
      });
    }
  }

  const host = requestHost(event);
  const cacheable = isCacheablePublicGet(event.url.pathname, method);

  // Do not keep a second HTML cache inside the isolate. Workers Cache is shared
  // and is purged after stock, price, garage, checkout, and booking writes.
  // An isolate copy survives that purge on other isolates, then a cache miss
  // can store the stale page again.
  return withRequestHost(host, () => withRequestDb(async () => {
    const result = await next();
    if (!(result instanceof Response)) return result;
    const headed = applyStoreHeaders(result, event);
    if (!cacheable) return headed;
    const headers = new Headers(headed.headers);
    headers.set("x-store-cache", "miss");
    return new Response(headed.body, {
      status: headed.status,
      statusText: headed.statusText,
      headers,
    });
  }));
}
