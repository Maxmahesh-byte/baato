/** Placeholder public origin when APP_ORIGIN is unset. One place, used everywhere. */
export const SITE_ORIGIN_FALLBACK = "https://nepalautoworld.com";

const ORIGIN_RE = /^https?:\/\/[^\s/]+$/i;

/**
 * Public site origin. `APP_ORIGIN` wins (no trailing slash). The browser build
 * also receives it as `VITE_APP_ORIGIN` so canonical links match the server.
 */
export function siteOrigin(
  env?: Record<string, string | undefined>,
): string {
  const source = env ?? (typeof process !== "undefined" ? process.env : {});
  const fromEnv = typeof source.APP_ORIGIN === "string" ? source.APP_ORIGIN : "";
  const viteOrigin =
    !env &&
    typeof import.meta !== "undefined" &&
    import.meta.env &&
    typeof import.meta.env.VITE_APP_ORIGIN === "string"
      ? import.meta.env.VITE_APP_ORIGIN
      : "";
  const raw = (fromEnv || viteOrigin).trim().replace(/\/+$/, "");
  if (ORIGIN_RE.test(raw)) return raw;
  return SITE_ORIGIN_FALLBACK;
}

export const SITE = {
  name: "Nepal Auto World",
  legal: "Nepal Auto World",
  garage: "Nepal Auto World Garage",
  get url(): string {
    return siteOrigin();
  },
  tagline: "Correct part. Same day. Back on the road.",
  description:
    "Nepal Auto World is Nepal’s vehicle-parts desk for motorcycles and cars. Exact fitment for Pulsar, Apache, FZ, Classic 350, Scorpio, Swift, Creta, and Hilux, with same-day delivery across Kathmandu Valley.",
  phone: "+977-1-5900000",
  email: "desk@nepalautoworld.com",
  city: "Kathmandu",
  country: "NP",
};

export function abs(path: string) {
  return `${SITE.url}${path.startsWith("/") ? path : `/${path}`}`;
}
