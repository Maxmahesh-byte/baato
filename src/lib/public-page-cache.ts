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
const store = new Map<string, CachedPage>();

export function clearPublicCache(): void {
  store.clear();
}

export function publicCacheKey(host: string, url: string): string {
  return `${host.toLowerCase()} ${url}`;
}

export function readPublicCache(key: string): Response | null {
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
