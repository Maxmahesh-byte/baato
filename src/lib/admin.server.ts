import { getCookie, getRequest, setCookie } from "@tanstack/react-start/server";
import {
  ADMIN_COOKIE,
  ADMIN_SESSION_MS,
  readAdminSecret,
  readAdminSession,
  secretsMatch,
  signAdminSession,
} from "./admin-session";
import { applyFulfillmentUpdate, listAdminOrders, type AdminOrder } from "./admin-store";
import { getSql, withTransaction } from "./db";
import { readRuntimeEnv } from "./runtime-env";
import { purgePublicStoreCache } from "./store-cache-purge";
import { isFulfillment } from "./fulfillment";
import {
  inventoryLines,
  parseStockUpdate,
  readStockMap,
  upsertInventory,
  type InventoryLine,
} from "./inventory";
import { applyCatalogueRows, catalogToCsv, parseCatalogueCsv, previewCatalogueRows } from "./catalogue-import";
import {
  listAdminProducts,
  parseProductInput,
  saveProduct,
  seedQuoteCatalog,
  type AdminProduct,
} from "./products.server";
import {
  deleteGarageRecord,
  listApplications,
  listBookings,
  listGarages,
  saveGarageRecord,
  setApplicationStatus,
  setBookingStatus,
} from "./garages.server";
import { isApplicationStatus, isBookingStatus } from "./garages";
import type { ApplicationRecord, BookingRecord, GarageRecord } from "./garages";
import { isInquiryStatus, type InquiryRecord } from "./checkout";
import { listInquiries, setInquiryStatus, invoicePdfForCode, settleCodPayment } from "./orders.server";

function secureCookie(): boolean {
  const configured = readRuntimeEnv("APP_ORIGIN");
  if (configured) return configured.startsWith("https://");
  try {
    const request = getRequest();
    const proto =
      request.headers.get("x-forwarded-proto") ?? new URL(request.url).protocol.replace(":", "");
    return proto === "https";
  } catch {
    return false;
  }
}

function cookieOptions(maxAge: number) {
  return { path: "/", httpOnly: true, sameSite: "lax" as const, secure: secureCookie(), maxAge };
}

export type AdminDenial = { ok: false; error: string };

export type AdminPage =
  | { configured: false }
  | { configured: true; authed: false }
  | {
      configured: true;
      authed: true;
      orders: AdminOrder[];
      inventory: InventoryLine[];
      products: AdminProduct[];
      garages: GarageRecord[];
      bookings: BookingRecord[];
      applications: ApplicationRecord[];
      inquiries: InquiryRecord[];
    };

/**
 * Session check for every desk read and write.
 * `cookie === undefined` reads the request cookie (the server-function path).
 * Tests and callers pass `null` or a token explicitly.
 */
export function denyAdmin(
  cookie: string | null | undefined,
  env: NodeJS.ProcessEnv = process.env,
): AdminDenial | null {
  const secret = readAdminSecret(env);
  if (!secret) return { ok: false, error: "Set ADMIN_SECRET before opening the desk." };
  const token = cookie === undefined ? requestCookie() : cookie || undefined;
  if (!readAdminSession(token, secret)) return { ok: false, error: "Sign in to the desk first." };
  return null;
}

function requestCookie(): string | undefined {
  try {
    return getCookie(ADMIN_COOKIE);
  } catch {
    return undefined;
  }
}

function gate(cookie?: string | null): AdminDenial | null {
  return denyAdmin(cookie);
}

export async function loadAdminPage(cookie?: string | null): Promise<AdminPage> {
  const secret = readAdminSecret();
  if (!secret) return { configured: false };
  if (gate(cookie)) return { configured: true, authed: false };
  const sql = await getSql();
  const [orders, map, garages, bookings, applications, inquiries] = await Promise.all([
    listAdminOrders(sql, { status: "", query: "" }),
    readStockMap(sql),
    listGarages(sql),
    listBookings(sql),
    listApplications(sql),
    listInquiries(sql),
  ]);
  return {
    configured: true,
    authed: true,
    orders,
    inventory: inventoryLines(map),
    products: await listAdminProducts(sql),
    garages,
    bookings,
    applications,
    inquiries,
  };
}

export async function loginAdmin(
  password: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const secret = readAdminSecret();
  if (!secret) return { ok: false, error: "Set ADMIN_SECRET before opening the desk." };
  if (!secretsMatch(password ?? "", secret))
    return { ok: false, error: "That password does not match." };
  setCookie(
    ADMIN_COOKIE,
    signAdminSession(secret),
    cookieOptions(Math.floor(ADMIN_SESSION_MS / 1000)),
  );
  return { ok: true };
}

export function logoutAdmin() {
  setCookie(ADMIN_COOKIE, "", cookieOptions(0));
}

export async function updateFulfillment(code: string, next: string, cookie?: string | null) {
  const denied = gate(cookie);
  if (denied) return denied;
  if (!isFulfillment(next)) return { ok: false as const, error: "Unknown status." };
  return withTransaction((sql) => applyFulfillmentUpdate(sql, code, next, settleCodPayment));
}

export async function updateStock(input: unknown, cookie?: string | null) {
  const denied = gate(cookie);
  if (denied) return denied;
  const parsed = parseStockUpdate(input);
  if (!parsed.ok) return parsed;
  const sql = await getSql();
  await upsertInventory(sql, parsed.slug, parsed.stock, parsed.available);
  await purgePublicStoreCache();
  return { ok: true as const };
}

export async function adminInvoice(code: string, cookie?: string | null) {
  const denied = gate(cookie);
  if (denied) return denied;
  return invoicePdfForCode(code);
}

export async function saveGarageAdmin(input: unknown, cookie?: string | null) {
  const denied = gate(cookie);
  if (denied) return denied;
  const sql = await getSql();
  const saved = await saveGarageRecord(sql, input);
  if (saved.ok) await purgePublicStoreCache();
  return saved;
}

export async function deleteGarageAdmin(slug: string, cookie?: string | null) {
  const denied = gate(cookie);
  if (denied) return denied;
  const sql = await getSql();
  const deleted = await deleteGarageRecord(sql, typeof slug === "string" ? slug : "");
  await purgePublicStoreCache();
  return deleted;
}

export async function setBookingStatusAdmin(
  id: string,
  status: string,
  cookie?: string | null,
) {
  const denied = gate(cookie);
  if (denied) return denied;
  if (!isBookingStatus(status)) return { ok: false as const, error: "Unknown booking status." };
  const sql = await getSql();
  return setBookingStatus(sql, id, status);
}

export async function setApplicationStatusAdmin(
  id: string,
  status: string,
  cookie?: string | null,
) {
  const denied = gate(cookie);
  if (denied) return denied;
  if (!isApplicationStatus(status)) {
    return { ok: false as const, error: "Unknown application status." };
  }
  const sql = await getSql();
  return setApplicationStatus(sql, id, status);
}

export async function setInquiryStatusAdmin(
  id: string,
  status: string,
  cookie?: string | null,
) {
  const denied = gate(cookie);
  if (denied) return denied;
  if (!isInquiryStatus(status)) return { ok: false as const, error: "Unknown note status." };
  const sql = await getSql();
  return setInquiryStatus(sql, id, status);
}

export async function saveProductAdmin(input: unknown, cookie?: string | null) {
  const denied = gate(cookie);
  if (denied) return denied;
  const parsed = parseProductInput(input);
  if (!parsed.ok) return parsed;
  const sql = await getSql();
  const product = await saveProduct(sql, parsed.value);
  await purgePublicStoreCache();
  return { ok: true as const, product };
}

export async function previewCatalogueAdmin(csv: string, cookie?: string | null, mode?: string) {
  const denied = gate(cookie);
  if (denied) return denied;
  const parsed = parseCatalogueCsv(typeof csv === "string" ? csv : "", mode);
  if (!parsed.ok) return parsed;
  const sql = await getSql();
  const preview = await previewCatalogueRows(sql, parsed.mode, parsed.rows);
  if (preview.errors.length) {
    return { ok: false as const, error: preview.errors.slice(0, 8).join(" "), errors: preview.errors, preview: preview.rows };
  }
  return { ok: true as const, mode: parsed.mode, preview: preview.rows, ignoredPrice: parsed.ignoredPrice };
}

export async function importCatalogueAdmin(csv: string, cookie?: string | null, mode?: string) {
  const denied = gate(cookie);
  if (denied) return denied;
  const parsed = parseCatalogueCsv(typeof csv === "string" ? csv : "", mode);
  if (!parsed.ok) return parsed;
  const sql = await getSql();
  const preview = await previewCatalogueRows(sql, parsed.mode, parsed.rows);
  if (preview.errors.length) {
    return { ok: false as const, error: preview.errors.slice(0, 8).join(" "), errors: preview.errors };
  }
  const applied = await applyCatalogueRows(sql, parsed.rows, parsed.mode);
  await purgePublicStoreCache();
  return {
    ok: true as const,
    updated: applied.updated.length,
    skipped: applied.skipped,
    ignoredPrice: parsed.ignoredPrice,
  };
}

export async function exportCatalogueAdmin(cookie?: string | null) {
  const denied = gate(cookie);
  if (denied) return denied;
  const sql = await getSql();
  const products = await listAdminProducts(sql);
  return { ok: true as const, csv: catalogToCsv(products) };
}

export async function seedCatalogueAdmin(cookie?: string | null) {
  const denied = gate(cookie);
  if (denied) return denied;
  const sql = await getSql();
  const result = await seedQuoteCatalog(sql);
  await purgePublicStoreCache();
  return { ok: true as const, ...result };
}

export async function demandReportAdmin(days?: number, cookie?: string | null) {
  const denied = gate(cookie);
  if (denied) return denied;
  const { loadDemandReport } = await import("./analytics.server");
  const { parseDemandRange } = await import("./analytics");
  const sql = await getSql();
  try {
    const report = await loadDemandReport(sql, parseDemandRange(days));
    return { ok: true as const, report };
  } catch {
    return { ok: false as const, error: "Demand counts are not available yet. Apply the latest migration." };
  }
}

export async function demandCsvAdmin(days?: number, cookie?: string | null) {
  const denied = gate(cookie);
  if (denied) return denied;
  const loaded = await demandReportAdmin(days, cookie);
  if (!loaded.ok) return loaded;
  const { demandReportCsv } = await import("./analytics.server");
  return { ok: true as const, csv: demandReportCsv(loaded.report), filename: `demand-${loaded.report.from}-to-${loaded.report.to}.csv` };
}
