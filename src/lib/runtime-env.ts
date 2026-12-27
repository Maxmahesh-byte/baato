/**
 * Server environment lookup that works on Node and on Cloudflare Workers.
 *
 * Workers only expose bindings and secrets during a request. Nitro copies the
 * Worker `env` object onto `globalThis.__env__` for that request, and the
 * `nodejs_compat` flag also mirrors string values onto `process.env`. Read
 * lazily — never cache `DATABASE_URL` at module load.
 */
export function readRuntimeEnv(key: string): string | undefined {
  const fromProcess =
    typeof process !== "undefined" && process.env ? process.env[key]?.trim() : undefined;
  if (fromProcess) return fromProcess;

  const cfEnv = (globalThis as { __env__?: Record<string, unknown> }).__env__;
  const fromCf = cfEnv?.[key];
  if (typeof fromCf === "string") {
    const trimmed = fromCf.trim();
    if (trimmed) return trimmed;
  }
  return undefined;
}

/** True inside the Cloudflare Workers / workerd runtime. */
export function isCloudflareWorkers(): boolean {
  return typeof (globalThis as { WebSocketPair?: unknown }).WebSocketPair !== "undefined";
}
