import { clearPublicCache } from "./public-page-cache.ts";
import { isCloudflareWorkers } from "./runtime-env.ts";

/** Drop cached public HTML after stock, catalog, garage, checkout, or booking changes. */
export async function purgePublicStoreCache(): Promise<void> {
  if (!isCloudflareWorkers()) return;
  clearPublicCache();
  try {
    const specifier = "cloudflare:workers";
    const workers = (await import(specifier)) as {
      cache?: { purge?: (options: { purgeEverything: boolean }) => Promise<unknown> };
    };
    await workers.cache?.purge?.({ purgeEverything: true });
  } catch {
    // Local Wrangler and hosts without Workers Cache keep the short TTL instead.
  }
}
