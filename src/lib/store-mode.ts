import { readRuntimeEnv } from "./runtime-env.ts";

/** Live store hides sample catalog rows and placeholder garages. Unset keeps the test store. */
export function isLiveStore(): boolean {
  return (readRuntimeEnv("STORE_MODE") ?? "").trim().toLowerCase() === "live";
}
