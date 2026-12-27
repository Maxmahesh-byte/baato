import { randomBytes } from "node:crypto";
import {
  bookingWhenLabel,
  parseApplicationInput,
  parseBookingInput,
  parseGarageInput,
  type ApplicationRecord,
  type ApplicationStatus,
  type BookingRecord,
  type BookingStatus,
  type GarageRecord,
  type GarageSummary,
  type LabourService,
  type PublicGarage,
} from "./garages.ts";
import { allowSubmission, honeypotTripped } from "./spam.ts";
import { isLiveStore } from "./store-mode.ts";
import type { TaggedSql } from "./sql-tag.ts";

const TOO_MANY = "Too many requests from this network. Try again in a little while.";
const HONEYPOT = "Could not send that.";

function asBool(value: unknown): boolean {
  return value === true || value === "t" || value === "true" || value === 1;
}

function asInt(value: unknown): number {
  const number = typeof value === "number" ? value : Number(value);
  return Number.isFinite(number) ? Math.trunc(number) : 0;
}

function asIso(value: unknown): string {
  if (value instanceof Date) return value.toISOString();
  return String(value ?? "");
}

function asServices(value: unknown): LabourService[] {
  const parsed = typeof value === "string" ? (JSON.parse(value) as unknown) : value;
  if (!Array.isArray(parsed)) return [];
  return parsed.flatMap((row) => {
    if (!row || typeof row !== "object") return [];
    const item = row as Record<string, unknown>;
    if (typeof item.id !== "string" || typeof item.name !== "string") return [];
    return [
      {
        id: item.id,
        name: item.name,
        price: asInt(item.price),
        detail: typeof item.detail === "string" ? item.detail : "",
      },
    ];
  });
}

function asSteps(value: unknown): string[] {
  const parsed = typeof value === "string" ? (JSON.parse(value) as unknown) : value;
  if (!Array.isArray(parsed)) return [];
  return parsed.filter((step): step is string => typeof step === "string");
}

function mapGarage(row: Record<string, unknown>): GarageRecord {
  return {
    slug: String(row.slug),
    name: String(row.name),
    town: String(row.town),
    address: String(row.address),
    phone: String(row.phone),
    whatsapp: String(row.whatsapp),
    hours: String(row.hours),
    blurb: String(row.blurb ?? ""),
    services: asServices(row.services),
    active: asBool(row.active),
    placeholder: asBool(row.placeholder),
  };
}

function code(prefix: string): string {
  return `${prefix}-${randomBytes(3).toString("hex").toUpperCase()}`;
}

function pgCode(err: unknown): string {
  return typeof err === "object" && err !== null && "code" in err
    ? String((err as { code: unknown }).code)
    : "";
}

export async function listGarages(sql: TaggedSql): Promise<GarageRecord[]> {
  const rows = await sql<Record<string, unknown>>`
    select * from garages order by town, name
  `;
  return rows.map(mapGarage);
}

export async function listActiveGarageSummaries(sql: TaggedSql): Promise<GarageSummary[]> {
  const rows = await sql<Record<string, unknown>>`
    select slug, name, town, address, hours, blurb, phone, services
    from garages
    where active = true
      and (${!isLiveStore()} or placeholder = false)
    order by town, name
  `;
  return rows.map((row) => {
    const services = asServices(row.services);
    const prices = services.map((item) => item.price).filter((price) => price > 0);
    return {
      slug: String(row.slug),
      name: String(row.name),
      town: String(row.town),
      address: String(row.address),
      hours: String(row.hours),
      blurb: String(row.blurb ?? ""),
      phone: String(row.phone ?? ""),
      labourFrom: prices.length ? Math.min(...prices) : 0,
    };
  });
}

export async function publicGarage(sql: TaggedSql, slug: string): Promise<PublicGarage | null> {
  const rows = await sql<Record<string, unknown>>`
    select * from garages
    where slug = ${slug} and active = true
      and (${!isLiveStore()} or placeholder = false)
  `;
  const garage = rows[0] ? mapGarage(rows[0]) : null;
  if (!garage) return null;
  const taken = await sql<{ when_label: string }>`
    select when_label from garage_bookings
    where garage_slug = ${slug} and kind = 'slot' and status <> 'cancelled'
  `;
  return {
    slug: garage.slug,
    name: garage.name,
    town: garage.town,
    address: garage.address,
    phone: garage.phone,
    whatsapp: garage.whatsapp,
    hours: garage.hours,
    blurb: garage.blurb,
    services: garage.services,
    takenSlots: taken.map((row) => row.when_label),
  };
}

export async function saveGarageRecord(
  sql: TaggedSql,
  input: unknown,
): Promise<{ ok: true; garage: GarageRecord } | { ok: false; error: string }> {
  const parsed = parseGarageInput(input);
  if (!parsed.ok) return parsed;
  const garage = parsed.value;
  if (garage.creating) {
    const existing = await sql<{ slug: string }>`select slug from garages where slug = ${garage.slug}`;
    if (existing[0]) return { ok: false, error: "That slug is already a bay. Open it to edit." };
  }
  const services = JSON.stringify(garage.services);
  await sql`
    insert into garages (
      slug, name, town, address, phone, whatsapp, hours, blurb, services, active, placeholder, updated_at
    ) values (
      ${garage.slug},
      ${garage.name},
      ${garage.town},
      ${garage.address},
      ${garage.phone},
      ${garage.whatsapp},
      ${garage.hours},
      ${garage.blurb},
      ${services}::jsonb,
      ${garage.active},
      ${garage.placeholder},
      now()
    )
    on conflict (slug) do update set
      name = excluded.name,
      town = excluded.town,
      address = excluded.address,
      phone = excluded.phone,
      whatsapp = excluded.whatsapp,
      hours = excluded.hours,
      blurb = excluded.blurb,
      services = excluded.services,
      active = excluded.active,
      placeholder = excluded.placeholder,
      updated_at = now()
  `;
  const rows = await sql<Record<string, unknown>>`select * from garages where slug = ${garage.slug}`;
  return { ok: true, garage: mapGarage(rows[0]) };
}

export async function deleteGarageRecord(
  sql: TaggedSql,
  slug: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const clean = slug.trim().toLowerCase();
  const bookings = await sql<{ n: unknown }>`
    select count(*)::int as n from garage_bookings where garage_slug = ${clean}
  `;
  if (asInt(bookings[0]?.n) > 0) {
    return {
      ok: false,
      error: "This bay has bookings. Mark it inactive instead of deleting it.",
    };
  }
  const removed = await sql<{ slug: string }>`delete from garages where slug = ${clean} returning slug`;
  if (!removed[0]) return { ok: false, error: "That bay is not on the desk." };
  return { ok: true };
}

export async function saveBookingRecord(
  sql: TaggedSql,
  input: unknown,
  ip: string,
): Promise<{ ok: true; id: string; whenLabel: string; garageName: string } | { ok: false; error: string }> {
  if (!(await allowSubmission(sql, `booking:${ip}`))) return { ok: false, error: TOO_MANY };
  if (honeypotTripped(input)) return { ok: false, error: HONEYPOT };
  const parsed = parseBookingInput(input);
  if (!parsed.ok) return parsed;
  const value = parsed.value;
  const found = await sql<Record<string, unknown>>`
    select * from garages where slug = ${value.garageSlug} and active = true
  `;
  const garage = found[0] ? mapGarage(found[0]) : null;
  if (!garage) return { ok: false, error: "That bay is not open." };
  if (isLiveStore() && garage.placeholder) return { ok: false, error: "That bay is not open." };
  const service = garage.services.find((item) => item.id === value.serviceId);
  if (!service) return { ok: false, error: "That labour line is not on this bay's card." };
  const whenLabel = bookingWhenLabel(value);
  const id = code("GB");
  try {
    await sql`
      insert into garage_bookings (
        id, garage_slug, kind, service_name, labour_npr, when_label, customer_name, phone, note
      ) values (
        ${id},
        ${garage.slug},
        ${value.kind},
        ${service.name},
        ${service.price},
        ${whenLabel},
        ${value.name},
        ${value.phone},
        ${value.note}
      )
    `;
  } catch (err) {
    if (pgCode(err) === "23505") {
      return { ok: false, error: "That bay window is already held." };
    }
    throw err;
  }
  const { purgePublicStoreCache } = await import("./store-cache-purge");
  await purgePublicStoreCache();
  return { ok: true, id, whenLabel, garageName: garage.name };
}

export async function listBookings(sql: TaggedSql): Promise<BookingRecord[]> {
  const rows = await sql<Record<string, unknown>>`
    select b.*, g.name as garage_name
    from garage_bookings b
    join garages g on g.slug = b.garage_slug
    order by b.created_at desc
    limit 200
  `;
  return rows.map((row) => ({
    id: String(row.id),
    garageSlug: String(row.garage_slug),
    garageName: String(row.garage_name),
    kind: String(row.kind) as BookingRecord["kind"],
    serviceName: String(row.service_name),
    labourNpr: asInt(row.labour_npr),
    whenLabel: String(row.when_label),
    customerName: String(row.customer_name),
    phone: String(row.phone),
    note: String(row.note ?? ""),
    status: String(row.status) as BookingStatus,
    createdAt: asIso(row.created_at),
  }));
}

export async function setBookingStatus(
  sql: TaggedSql,
  id: string,
  status: BookingStatus,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const rows = await sql<{ id: string }>`
    update garage_bookings set status = ${status} where id = ${id} returning id
  `;
  if (!rows[0]) return { ok: false, error: "That booking is not on the desk." };
  return { ok: true };
}

export async function saveApplicationRecord(
  sql: TaggedSql,
  input: unknown,
  ip: string,
): Promise<{ ok: true; id: string; shopName: string } | { ok: false; error: string }> {
  if (!(await allowSubmission(sql, `application:${ip}`))) return { ok: false, error: TOO_MANY };
  if (honeypotTripped(input)) return { ok: false, error: HONEYPOT };
  const parsed = parseApplicationInput(input);
  if (!parsed.ok) return parsed;
  const value = parsed.value;
  const id = code("GA");
  await sql`
    insert into garage_applications (
      id, shop_name, city, contact_name, phone, note, steps
    ) values (
      ${id},
      ${value.shopName},
      ${value.city},
      ${value.contactName},
      ${value.phone},
      ${value.note},
      ${JSON.stringify(value.steps)}::jsonb
    )
  `;
  return { ok: true, id, shopName: value.shopName };
}

export async function listApplications(sql: TaggedSql): Promise<ApplicationRecord[]> {
  const rows = await sql<Record<string, unknown>>`
    select * from garage_applications order by created_at desc limit 200
  `;
  return rows.map((row) => ({
    id: String(row.id),
    shopName: String(row.shop_name),
    city: String(row.city),
    contactName: String(row.contact_name),
    phone: String(row.phone),
    note: String(row.note ?? ""),
    steps: asSteps(row.steps),
    status: String(row.status) as ApplicationStatus,
    createdAt: asIso(row.created_at),
  }));
}

export async function setApplicationStatus(
  sql: TaggedSql,
  id: string,
  status: ApplicationStatus,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const rows = await sql<{ id: string }>`
    update garage_applications set status = ${status} where id = ${id} returning id
  `;
  if (!rows[0]) return { ok: false, error: "That application is not on the desk." };
  return { ok: true };
}
