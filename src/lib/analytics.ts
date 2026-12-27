/** Shared demand-event rules. Safe to import from the browser. */

export const DEMAND_KINDS = [
  "search",
  "part_view",
  "vehicle",
  "wa_click",
  "email_click",
  "quote_request",
  "cart_add",
  "traffic",
] as const;

export type DemandKind = (typeof DEMAND_KINDS)[number];

export type DemandEvent = {
  kind: DemandKind;
  dim: string;
  extra?: string;
  metric?: number;
};

export const TRAFFIC_SOURCES = [
  "direct",
  "google",
  "bing",
  "facebook",
  "instagram",
  "youtube",
  "whatsapp",
  "other_search",
  "other_social",
  "referral",
  "internal",
] as const;

export type TrafficSource = (typeof TRAFFIC_SOURCES)[number];

const KIND_SET = new Set<string>(DEMAND_KINDS);
const TRAFFIC_SET = new Set<string>(TRAFFIC_SOURCES);
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const EMAIL = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/gi;
const PHONE = /(?:\+?977[\s-]?)?(?:98|97)\d[\s-]?\d{3}[\s-]?\d{4}|\b\d{10,13}\b/g;

export function isDemandKind(value: string): value is DemandKind {
  return KIND_SET.has(value);
}

/** Drop emails and phone numbers before a search term is stored. */
export function scrubSearchTerm(raw: string): string {
  return raw
    .replace(EMAIL, " ")
    .replace(PHONE, " ")
    .toLowerCase()
    .replace(/[^a-z0-9\u0900-\u097f\s./-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80);
}

export function scrubSlug(raw: string): string {
  const value = raw.trim().toLowerCase().slice(0, 80);
  return SLUG.test(value) ? value : "";
}

export function scrubCount(raw: unknown): number {
  const n = typeof raw === "number" ? raw : Number(raw);
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.min(Math.floor(n), 5000);
}

export function classifyReferrer(referrer: string, siteHost: string): TrafficSource {
  const host = siteHost.trim().toLowerCase().replace(/:\d+$/, "");
  if (!referrer.trim()) return "direct";
  let url: URL;
  try {
    url = new URL(referrer);
  } catch {
    return "direct";
  }
  const refHost = url.hostname.toLowerCase();
  if (!refHost) return "direct";
  if (host && (refHost === host || refHost.endsWith(`.${host}`))) return "internal";
  if (refHost.includes("google.")) return "google";
  if (refHost.includes("bing.") || refHost.includes("yahoo.")) return "bing";
  if (refHost.includes("facebook.") || refHost.includes("fb.")) return "facebook";
  if (refHost.includes("instagram.")) return "instagram";
  if (refHost.includes("youtube.") || refHost.includes("youtu.be")) return "youtube";
  if (refHost.includes("whatsapp.") || refHost === "wa.me") return "whatsapp";
  if (refHost.includes("duckduckgo.") || refHost.includes("search.")) return "other_search";
  if (
    refHost.includes("tiktok.") ||
    refHost.includes("twitter.") ||
    refHost === "x.com" ||
    refHost.includes("linkedin.")
  ) {
    return "other_social";
  }
  return "referral";
}

export function sanitizeDemandEvent(input: unknown): DemandEvent | null {
  if (!input || typeof input !== "object") return null;
  const row = input as Record<string, unknown>;
  const kind = typeof row.kind === "string" ? row.kind : "";
  if (!isDemandKind(kind)) return null;
  const dimRaw = typeof row.dim === "string" ? row.dim : "";
  const extraRaw = typeof row.extra === "string" ? row.extra : "";
  const metric = scrubCount(row.metric);

  if (kind === "search") {
    const dim = scrubSearchTerm(dimRaw);
    if (dim.length < 2) return null;
    return { kind, dim, extra: String(scrubCount(extraRaw || metric)), metric: scrubCount(extraRaw || metric) };
  }
  if (kind === "traffic") {
    const dim = dimRaw.trim().toLowerCase();
    if (!TRAFFIC_SET.has(dim)) return null;
    return { kind, dim, extra: "", metric: 0 };
  }
  if (kind === "vehicle") {
    const dim = scrubSlug(dimRaw);
    if (!dim) return null;
    return { kind, dim, extra: "", metric: 0 };
  }
  if (kind === "part_view" || kind === "cart_add") {
    const dim = scrubSlug(dimRaw);
    if (!dim) return null;
    return { kind, dim, extra: "", metric: 0 };
  }
  if (kind === "wa_click" || kind === "email_click" || kind === "quote_request") {
    const dim = scrubSlug(dimRaw) || (dimRaw.trim() === "general" ? "general" : "");
    if (!dim) return null;
    const extra = extraRaw === "email" || extraRaw === "whatsapp" ? extraRaw : "";
    return { kind, dim, extra, metric: 0 };
  }
  return null;
}

const BOT_UA =
  /bot|crawl|spider|slurp|bingpreview|facebookexternalhit|telegrambot|preview|lighthouse|pingdom|monitor|headless|phantom|selenium|puppeteer|playwright/i;

export function looksLikeBot(userAgent: string, webdriver = false): boolean {
  if (webdriver) return true;
  const ua = userAgent.trim();
  if (!ua) return true;
  return BOT_UA.test(ua);
}

export type DemandRange = 7 | 30 | 90;

export type DemandRow = { dim: string; extra: string; n: number; metric: number };

export type DemandReport = {
  days: DemandRange;
  from: string;
  to: string;
  searches: DemandRow[];
  zeroSearches: DemandRow[];
  partViews: DemandRow[];
  vehicles: DemandRow[];
  whatsappClicks: DemandRow[];
  emailClicks: DemandRow[];
  quoteRequests: DemandRow[];
  cartAdds: DemandRow[];
  traffic: DemandRow[];
  inquiries: number;
  orders: number;
  revenuePaisa: number;
  orderedParts: DemandRow[];
};

export function parseDemandRange(value: unknown): DemandRange {
  const n = Number(value);
  if (n === 7 || n === 30 || n === 90) return n;
  return 30;
}

export function parseDemandPayload(input: unknown): DemandEvent[] {
  if (!input || typeof input !== "object") return [];
  const events = (input as { events?: unknown }).events;
  if (!Array.isArray(events)) return [];
  const clean: DemandEvent[] = [];
  for (const item of events.slice(0, 12)) {
    const event = sanitizeDemandEvent(item);
    if (event) clean.push(event);
  }
  return clean;
}
