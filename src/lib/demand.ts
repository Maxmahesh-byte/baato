import { classifyReferrer, looksLikeBot, type DemandEvent, type DemandKind } from "./analytics";

const ENDPOINT = "/api/analytics";
const queue: DemandEvent[] = [];
let timer: number | null = null;

function canTrack(): boolean {
  if (typeof window === "undefined") return false;
  if (window.location.pathname.startsWith("/admin")) return false;
  if (looksLikeBot(navigator.userAgent, Boolean(navigator.webdriver))) return false;
  return true;
}

function flush() {
  if (timer != null) {
    window.clearTimeout(timer);
    timer = null;
  }
  if (!queue.length || !canTrack()) {
    queue.length = 0;
    return;
  }
  const events = queue.splice(0, 12);
  const body = JSON.stringify({ events });
  try {
    const blob = new Blob([body], { type: "application/json" });
    if (navigator.sendBeacon?.(ENDPOINT, blob)) return;
  } catch {
    // Fall through to fetch. Shopping must not wait on tracking.
  }
  void fetch(ENDPOINT, {
    method: "POST",
    body,
    keepalive: true,
    headers: { "content-type": "application/json" },
  }).catch(() => undefined);
}

function schedule() {
  if (timer != null) return;
  timer = window.setTimeout(() => {
    timer = null;
    flush();
  }, 1200);
}

/** Queue a demand event. Never throws and never blocks the page. */
export function trackDemand(kind: DemandKind, dim: string, extra = "", metric = 0) {
  try {
    if (!canTrack()) return;
    queue.push({ kind, dim, extra, metric });
    if (queue.length >= 8) flush();
    else schedule();
  } catch {
    // Ignore tracker failures.
  }
}

export function trackOnce(key: string, kind: DemandKind, dim: string, extra = "", metric = 0) {
  try {
    if (!canTrack()) return;
    const storeKey = `naw-demand:${key}`;
    if (sessionStorage.getItem(storeKey)) return;
    sessionStorage.setItem(storeKey, "1");
    trackDemand(kind, dim, extra, metric);
  } catch {
    trackDemand(kind, dim, extra, metric);
  }
}

export function trackTrafficOnce() {
  try {
    if (!canTrack()) return;
    if (sessionStorage.getItem("naw-demand:traffic")) return;
    sessionStorage.setItem("naw-demand:traffic", "1");
    const source = classifyReferrer(document.referrer, window.location.hostname);
    trackDemand("traffic", source);
  } catch {
    // Ignore.
  }
}

export function bindDemandFlush() {
  if (typeof window === "undefined") return () => undefined;
  const onHide = () => flush();
  window.addEventListener("pagehide", onHide);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") flush();
  });
  return () => window.removeEventListener("pagehide", onHide);
}
