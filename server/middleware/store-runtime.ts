/**
 * Per-request headers, public HTML cache, and database scope.
 *
 * - workers.dev responses are noindex, including the HTML robots meta.
 * - Public GET HTML can be reused for a few seconds. Cart, checkout, orders,
 *   admin, and API responses are never stored.
 * - On Workers, Neon reads go over HTTP. A pg pool is opened only when a
 *   transaction needs one, and it is closed at the end of the request.
 */
import {
  cacheControlFor,
  isCacheablePublicGet,
  isWorkersDevHost,
  rewriteTestHostRobots,
  testRobotsTxt,
} from "../../src/lib/cloudflare-http.ts";
import { withRequestDb } from "../../src/lib/db.ts";
import { publicCacheKey, readPublicCache, writePublicCache } from "../../src/lib/public-page-cache.ts";
import { sitemapXml, robotsTxt, indexablePaths } from "../../src/lib/seo.ts";
import { siteOrigin } from "../../src/lib/site.ts";

interface StoreEvent {
  url: URL;
  req: { method: string; headers: Headers };
}

const PUBLIC_TTL_MS = 15_000;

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

async function rewriteHtmlIfNeeded(response: Response, host: string): Promise<Response> {
  if (!isWorkersDevHost(host)) return response;
  const type = response.headers.get("content-type") ?? "";
  if (!type.includes("text/html")) return response;
  const html = rewriteTestHostRobots(await response.text());
  const headers = new Headers(response.headers);
  headers.delete("content-length");
  return new Response(html, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

function seoFile(event: StoreEvent): Response | null {
  const path = event.url.pathname;
  if (path !== "/robots.txt" && path !== "/sitemap.xml") return null;
  const host = requestHost(event);
  const testHost = isWorkersDevHost(host);
  if (path === "/robots.txt") {
    const body = testHost ? testRobotsTxt() : robotsTxt(siteOrigin());
    return new Response(body, {
      headers: {
        "content-type": "text/plain; charset=utf-8",
        "cache-control": testHost ? "private, no-store" : "public, max-age=300",
        vary: "Host",
        ...(testHost ? { "x-robots-tag": "noindex, nofollow" } : {}),
      },
    });
  }
  const body = sitemapXml(indexablePaths(), siteOrigin());
  return new Response(body, {
    headers: {
      "content-type": "application/xml; charset=utf-8",
      "cache-control": testHost ? "private, no-store" : "public, max-age=300",
      vary: "Host",
      ...(testHost ? { "x-robots-tag": "noindex, nofollow" } : {}),
    },
  });
}

export default async function storeRuntimeMiddleware(
  event: StoreEvent,
  next: () => unknown | Promise<unknown>,
): Promise<unknown> {
  const seo = seoFile(event);
  if (seo) return seo;

  const host = requestHost(event);
  const method = (event.req.method ?? "GET").toUpperCase();
  const cacheable = isCacheablePublicGet(event.url.pathname, method);
  const key = publicCacheKey(host, event.url.pathname + event.url.search);

  if (cacheable) {
    const cached = readPublicCache(key);
    if (cached) {
      cached.headers.set("x-store-cache", "isolate-hit");
      return cached;
    }
  }

  return withRequestDb(async () => {
    const result = await next();
    if (!(result instanceof Response)) return result;
    const rewritten = await rewriteHtmlIfNeeded(result, host);
    const headed = applyStoreHeaders(rewritten, event);
    if (!cacheable) return headed;
    const stored = await writePublicCache(key, headed, PUBLIC_TTL_MS);
    stored.headers.set("x-store-cache", "miss");
    return stored;
  });
}
