import { isWorkersDevHost } from "./cloudflare-http.ts";

type HostReader = () => string;

const globalRef = globalThis as typeof globalThis & {
  __readStoreHost__?: HostReader;
};

/** Server middleware registers the request host. The browser uses the page host. */
export function currentRequestHost(): string {
  if (typeof window !== "undefined") return window.location.host;
  return globalRef.__readStoreHost__?.() ?? "";
}

/** Public pages stay indexable on the shop domain and noindex on the workers.dev test host. */
export function seoRobots(content: string): string {
  return isWorkersDevHost(currentRequestHost()) ? "noindex,nofollow" : content;
}
