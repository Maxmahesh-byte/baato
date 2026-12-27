/**
 * Short-lived cache for public HTML inside one Worker isolate.
 * Workers Caching, when enabled, sits in front of this and can skip the
 * Worker entirely. This map still helps local Wrangler and a warm isolate
 * when the edge cache misses.
 */
type CachedPage = {
  expires: number;
  status: number;
  headers: [string, string][];
  body: ArrayBuffer;
};

const MAX_ENTRIES = 48;

// The Worker bundle can evaluate this module more than once. Keep one map so
// an admin, checkout, or booking purge clears the same entries middleware reads.
const globalRef = globalThis as typeof globalThis & {
  __storePublicCache__?: Map<string, CachedPage>;
};

function cacheStore(): Map<string, CachedPage> {
  globalRef.__storePublicCache__ ??= new Map();
  return globalRef.__storePublicCache__;
}

export function clearPublicCache(): void {
  cacheStore().clear();
}

export function publicCacheKey(host: string, url: string): string {
  return `${host.toLowerCase()} ${url}`;
}

export function readPublicCache(key: string): Response | null {
  const store = cacheStore();
  const hit = store.get(key);
  if (!hit) return null;
  if (hit.expires <= Date.now()) {
    store.delete(key);
    return null;
  }
  return new Response(hit.body.slice(0), {
    status: hit.status,
    headers: hit.headers,
  });
}

export async function writePublicCache(key: string, response: Response, ttlMs: number): Promise<Response> {
  if (response.status !== 200) return response;
  if (response.headers.has("set-cookie")) return response;
  const type = response.headers.get("content-type") ?? "";
  if (!type.includes("text/html")) return response;
  const body = await response.arrayBuffer();
  const store = cacheStore();
  if (store.size >= MAX_ENTRIES) {
    const oldest = store.keys().next().value;
    if (oldest) store.delete(oldest);
  }
  const headers = [...response.headers.entries()];
  store.set(key, {
    expires: Date.now() + ttlMs,
    status: response.status,
    headers,
    body,
  });
  return new Response(body.slice(0), { status: response.status, headers });
}
