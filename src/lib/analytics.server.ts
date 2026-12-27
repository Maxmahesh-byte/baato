import { createHash } from "node:crypto";
import { ADMIN_COOKIE, readAdminSecret, readAdminSession } from "./admin-session";
import {
  looksLikeBot,
  parseDemandPayload,
  parseDemandRange,
  type DemandEvent,
  type DemandRange,
  type DemandReport,
  type DemandRow,
} from "./analytics";
import { getSql, type Sql } from "./db";
import { kathmanduDate } from "./garages";
import type { TaggedSql } from "./sql-tag";

const RETAIN_DAYS = 90;
const RATE_LIMIT = 80;
const MAX_BODY = 4096;

export type { DemandRange, DemandReport, DemandRow };

function cookieValue(header: string, name: string): string | undefined {
  for (const part of header.split(";")) {
    const trimmed = part.trim();
    if (!trimmed.startsWith(`${name}=`)) continue;
    return trimmed.slice(name.length + 1);
  }
  return undefined;
}

function requestIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "";
  const ip =
    request.headers.get("cf-connecting-ip")?.trim() ||
    forwarded ||
    request.headers.get("x-real-ip")?.trim() ||
    "local";
  return ip.slice(0, 80).replace(/[^\w.:]/g, "") || "local";
}

function rateBucket(ip: string, day: string): string {
  return createHash("sha256").update(`naw-demand:${day}:${ip}`).digest("hex").slice(0, 32);
}

function sameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  try {
    return new URL(origin).host === new URL(request.url).host;
  } catch {
    return false;
  }
}

function adminVisit(request: Request): boolean {
  const secret = readAdminSecret();
  if (!secret) return false;
  const token = cookieValue(request.headers.get("cookie") ?? "", ADMIN_COOKIE);
  return readAdminSession(token, secret);
}

function emptyOk(): Response {
  return new Response(null, { status: 204, headers: { "cache-control": "no-store" } });
}

async function pruneIfNeeded(sql: Sql, today: string) {
  const rows = await sql<{ pruned_on: string | null }>`
    select pruned_on::text as pruned_on from demand_meta where id = 1
  `;
  if (rows[0]?.pruned_on === today) return;
  await sql`delete from demand_daily where day < (${today}::date - ${RETAIN_DAYS}::int)`;
  await sql`delete from demand_rate where day < (${today}::date - 2)`;
  await sql`
    insert into demand_meta (id, pruned_on) values (1, ${today}::date)
    on conflict (id) do update set pruned_on = excluded.pruned_on
  `;
}

async function allowBatch(sql: Sql, day: string, bucket: string): Promise<boolean> {
  const rows = await sql<{ n: number }>`
    insert into demand_rate (day, bucket, n)
    values (${day}::date, ${bucket}, 1)
    on conflict (day, bucket) do update set n = demand_rate.n + 1
    returning n
  `;
  return Number(rows[0]?.n ?? RATE_LIMIT + 1) <= RATE_LIMIT;
}

export async function recordDemandEvents(sql: TaggedSql, events: DemandEvent[], day = kathmanduDate(0)) {
  const merged = new Map<string, { event: DemandEvent; n: number; metric: number }>();
  for (const event of events) {
    const extra = event.extra ?? "";
    const key = `${event.kind}|${event.dim}|${extra}`;
    const hit = merged.get(key);
    if (hit) {
      hit.n += 1;
      hit.metric += event.metric ?? 0;
    } else {
      merged.set(key, { event: { ...event, extra }, n: 1, metric: event.metric ?? 0 });
    }
  }
  for (const row of merged.values()) {
    const extra = row.event.extra ?? "";
    await sql`
      insert into demand_daily (day, kind, dim, extra, n, metric, revenue_paisa)
      values (${day}::date, ${row.event.kind}, ${row.event.dim}, ${extra}, ${row.n}, ${row.metric}, 0)
      on conflict (day, kind, dim, extra) do update set
        n = demand_daily.n + excluded.n,
        metric = demand_daily.metric + excluded.metric
    `;
  }
}

export async function handleAnalyticsRequest(request: Request): Promise<Response> {
  try {
    if (request.method !== "POST") return emptyOk();
    if (!sameOrigin(request)) return emptyOk();
    if (adminVisit(request)) return emptyOk();
    if (looksLikeBot(request.headers.get("user-agent") ?? "")) return emptyOk();
    const length = Number(request.headers.get("content-length") ?? "0");
    if (length > MAX_BODY) return emptyOk();
    const text = await request.text();
    if (text.length > MAX_BODY) return emptyOk();
    let payload: unknown = null;
    try {
      payload = JSON.parse(text) as unknown;
    } catch {
      return emptyOk();
    }
    const events = parseDemandPayload(payload);
    if (!events.length) return emptyOk();
    const sql = await getSql();
    const day = kathmanduDate(0);
    await pruneIfNeeded(sql, day);
    const allowed = await allowBatch(sql, day, rateBucket(requestIp(request), day));
    if (!allowed) return emptyOk();
    await recordDemandEvents(sql, events, day);
    return emptyOk();
  } catch {
    return emptyOk();
  }
}

async function topRows(sql: Sql, kind: string, from: string, extraEquals?: string): Promise<DemandRow[]> {
  if (extraEquals != null) {
    return sql<DemandRow>`
      select dim, extra, sum(n)::int as n, sum(metric)::int as metric
      from demand_daily
      where day >= ${from}::date and kind = ${kind} and extra = ${extraEquals}
      group by dim, extra
      order by n desc, dim
      limit 25
    `;
  }
  return sql<DemandRow>`
    select dim, extra, sum(n)::int as n, sum(metric)::int as metric
    from demand_daily
    where day >= ${from}::date and kind = ${kind}
    group by dim, extra
    order by n desc, dim
    limit 25
  `;
}

export async function loadDemandReport(sql: Sql, days: DemandRange = 30): Promise<DemandReport> {
  const range = parseDemandRange(days);
  const to = kathmanduDate(0);
  const from = kathmanduDate(-(range - 1));
  const [
    searches,
    zeroSearches,
    partViews,
    vehicles,
    whatsappClicks,
    emailClicks,
    quoteRequests,
    cartAdds,
    traffic,
    inquiryRows,
    orderRows,
    orderedParts,
  ] = await Promise.all([
    sql<DemandRow>`
      select dim, '' as extra, sum(n)::int as n, sum(metric)::int as metric
      from demand_daily
      where day >= ${from}::date and kind = 'search'
      group by dim
      order by n desc, dim
      limit 25
    `,
    topRows(sql, "search", from, "0"),
    topRows(sql, "part_view", from),
    topRows(sql, "vehicle", from),
    topRows(sql, "wa_click", from),
    topRows(sql, "email_click", from),
    topRows(sql, "quote_request", from),
    topRows(sql, "cart_add", from),
    topRows(sql, "traffic", from),
    sql<{ n: number }>`
      select count(*)::int as n from inquiries
      where created_at >= (${from}::date::timestamp at time zone 'Asia/Kathmandu')
    `,
    sql<{ n: number; revenue: number }>`
      select count(*)::int as n, coalesce(sum(total_paisa), 0)::int as revenue
      from orders
      where created_at >= (${from}::date::timestamp at time zone 'Asia/Kathmandu')
        and status <> 'cancelled'
    `,
    sql<DemandRow>`
      select coalesce(line->>'slug', '') as dim,
             coalesce(line->>'sku', '') as extra,
             sum(coalesce((line->>'qty')::int, 0))::int as n,
             0 as metric
      from orders
      cross join lateral jsonb_array_elements(lines) as line
      where created_at >= (${from}::date::timestamp at time zone 'Asia/Kathmandu')
        and status <> 'cancelled'
      group by 1, 2
      order by n desc
      limit 25
    `,
  ]);

  return {
    days: range,
    from,
    to,
    searches,
    zeroSearches,
    partViews,
    vehicles,
    whatsappClicks,
    emailClicks,
    quoteRequests,
    cartAdds,
    traffic,
    inquiries: Number(inquiryRows[0]?.n ?? 0),
    orders: Number(orderRows[0]?.n ?? 0),
    revenuePaisa: Number(orderRows[0]?.revenue ?? 0),
    orderedParts,
  };
}

function csvCell(value: string | number): string {
  const text = String(value);
  if (/[",\n]/.test(text)) return `"${text.replaceAll('"', '""')}"`;
  return text;
}

function csvSection(title: string, rows: DemandRow[], extraLabel = "detail"): string {
  const lines = [`${title}`, `term,${extraLabel},count,result_sum`];
  for (const row of rows) {
    lines.push([csvCell(row.dim), csvCell(row.extra), csvCell(row.n), csvCell(row.metric)].join(","));
  }
  if (!rows.length) lines.push(",,0,0");
  return lines.join("\n");
}

export function demandReportCsv(report: DemandReport): string {
  return [
    `Nepal Auto World demand report,${report.from} to ${report.to}`,
    `orders,${report.orders}`,
    `revenue_paisa,${report.revenuePaisa}`,
    `contact_notes,${report.inquiries}`,
    "",
    csvSection("searches", report.searches, "result_count"),
    "",
    csvSection("zero_result_searches", report.zeroSearches, "result_count"),
    "",
    csvSection("part_views", report.partViews),
    "",
    csvSection("vehicles", report.vehicles),
    "",
    csvSection("whatsapp_clicks", report.whatsappClicks, "channel"),
    "",
    csvSection("email_clicks", report.emailClicks, "channel"),
    "",
    csvSection("quote_requests", report.quoteRequests, "channel"),
    "",
    csvSection("cart_adds", report.cartAdds),
    "",
    csvSection("traffic", report.traffic),
    "",
    csvSection("ordered_parts", report.orderedParts, "sku"),
    "",
  ].join("\n");
}

export { parseDemandRange };
