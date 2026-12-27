/**
 * Per-request headers and database scope for every Nitro deploy, including
 * Cloudflare Workers.
 *
 * - workers.dev responses are noindex and robots.txt disallows the whole host.
 * - Cart, checkout, order, admin, and API responses are never publicly cached.
 * - On Workers, Postgres connections are opened for the request and closed
 *   afterwards. A pool kept across requests hangs on the second invocation.
 */
import {
  cacheControlFor,
  isWorkersDevHost,
  testRobotsTxt,
} from "../../src/lib/cloudflare-http.ts";
import { withRequestDb } from "../../src/lib/db.ts";
import { sitemapXml, robotsTxt, indexablePaths } from "../../src/lib/seo.ts";
import { siteOrigin } from "../../src/lib/site.ts";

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
  if (isWorkersDevHost(host)) {
    headers.set("x-robots-tag", "noindex, nofollow");
  }
  return new Response(response.body, {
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
        ...(testHost ? { "x-robots-tag": "noindex, nofollow" } : {}),
      },
    });
  }
  const body = sitemapXml(indexablePaths(), siteOrigin());
  return new Response(body, {
    headers: {
      "content-type": "application/xml; charset=utf-8",
      "cache-control": testHost ? "private, no-store" : "public, max-age=300",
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

  return withRequestDb(async () => {
    const result = await next();
    if (result instanceof Response) return applyStoreHeaders(result, event);
    return result;
  });
}
