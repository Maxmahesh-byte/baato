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
  const cfEnv =
    !env && typeof globalThis !== "undefined"
      ? (globalThis as { __env__?: Record<string, unknown> }).__env__
      : undefined;
  const fromEnv =
    typeof source.APP_ORIGIN === "string" && source.APP_ORIGIN.trim()
      ? source.APP_ORIGIN
      : typeof cfEnv?.APP_ORIGIN === "string"
        ? cfEnv.APP_ORIGIN
        : "";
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
  tagline: "Motorcycle and car parts, delivered across Nepal.",
  description:
    "Nepal Auto World sells motorcycle, car, and EV parts in Nepal. Find parts by vehicle, ask for a quote, and pay cash on delivery.",
  operator: "Aradhya Import Export",
  address: "Ward 7, Pannahiti Marg, Kathmandu, Nepal",
  registration: "139055/074/75",
  city: "Kathmandu",
  country: "NP",
};

/** Public contact email. CONTACT_EMAIL wins. A blank value hides the address. */
export function contactEmail(env?: Record<string, string | undefined>): string {
  const source = env ?? (typeof process !== "undefined" ? process.env : {});
  const cfEnv =
    !env && typeof globalThis !== "undefined"
      ? (globalThis as { __env__?: Record<string, unknown> }).__env__
      : undefined;
  const raw =
    (typeof source.CONTACT_EMAIL === "string" && source.CONTACT_EMAIL) ||
    (typeof cfEnv?.CONTACT_EMAIL === "string" ? cfEnv.CONTACT_EMAIL : "") ||
    "";
  const email = raw.trim();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : "";
}

export function abs(path: string) {
  return `${SITE.url}${path.startsWith("/") ? path : `/${path}`}`;
}
