import { normalizeNepalPhone } from "./checkout.ts";

export type LabourService = {
  id: string;
  name: string;
  price: number;
  detail: string;
};

export type BookingKind = "slot" | "pickup" | "callback";
export type BookingStatus = "new" | "confirmed" | "done" | "cancelled";
export type ApplicationStatus = "new" | "reviewing" | "accepted" | "declined";

export const BOOKING_STATUSES: BookingStatus[] = ["new", "confirmed", "done", "cancelled"];
export const APPLICATION_STATUSES: ApplicationStatus[] = [
  "new",
  "reviewing",
  "accepted",
  "declined",
];

/** Seeded bays. The sitemap lists these; the database is the live source. */
export const seededGarageSlugs = ["koteshwor", "pokhara", "butwal"] as const;

export const slots = ["08:30–10:30", "11:00–13:00", "14:00–16:00", "16:30–18:30"] as const;

export const defaultServices: LabourService[] = [
  {
    id: "service",
    name: "Periodic service",
    price: 1500,
    detail: "Oil and filter change, chain oil, and a written list of the work.",
  },
  {
    id: "brake",
    name: "Brake job",
    price: 800,
    detail: "Fit pads or shoes. Parts are billed separately.",
  },
  {
    id: "chain",
    name: "Chain and sprocket",
    price: 600,
    detail: "Fit a matched chain and sprocket set. The old sprocket is not reused.",
  },
  {
    id: "battery",
    name: "Battery and charging test",
    price: 400,
    detail: "Fit the battery and check the charging before you leave.",
  },
  {
    id: "inspect",
    name: "Pre-buy inspection",
    price: 1200,
    detail: "A short written report on a used bike or small car.",
  },
];

export const brandSteps = [
  {
    id: "card",
    title: "Listed labour prices",
    detail: "Show the Nepal Auto World labour prices. Do not change them at the counter.",
  },
  {
    id: "parts",
    title: "Named parts",
    detail: "Use parts from Nepal Auto World, with the name and size on the box.",
  },
  {
    id: "card-out",
    title: "A written job",
    detail: "Give the customer a written list of the work that was done.",
  },
  {
    id: "hours",
    title: "The same hours",
    detail: "The hours on the door match the hours on the page.",
  },
  {
    id: "phone",
    title: "One phone number",
    detail: "Calls and WhatsApp go to the workshop number on the page.",
  },
  {
    id: "sign",
    title: "The sign",
    detail: "Nepal Auto World Garage is on the shutter. The old shop name can stay smaller underneath.",
  },
  {
    id: "tech",
    title: "Someone trained",
    detail: "A person at the workshop can follow the checklist when the owner is away.",
  },
] as const;

export type GarageRecord = {
  slug: string;
  name: string;
  town: string;
  address: string;
  phone: string;
  whatsapp: string;
  hours: string;
  blurb: string;
  services: LabourService[];
  active: boolean;
  placeholder: boolean;
};

export type PublicGarage = {
  slug: string;
  name: string;
  town: string;
  address: string;
  phone: string;
  whatsapp: string;
  hours: string;
  blurb: string;
  services: LabourService[];
  takenSlots: string[];
};

export type GarageSummary = {
  slug: string;
  name: string;
  town: string;
  address: string;
  hours: string;
  blurb: string;
  phone: string;
  labourFrom: number;
};

export type BookingRecord = {
  id: string;
  garageSlug: string;
  garageName: string;
  kind: BookingKind;
  serviceName: string;
  labourNpr: number;
  whenLabel: string;
  customerName: string;
  phone: string;
  note: string;
  status: BookingStatus;
  createdAt: string;
};

export type ApplicationRecord = {
  id: string;
  shopName: string;
  city: string;
  contactName: string;
  phone: string;
  note: string;
  steps: string[];
  status: ApplicationStatus;
  createdAt: string;
};

export type GarageWrite = {
  slug: string;
  name: string;
  town: string;
  address: string;
  phone: string;
  whatsapp: string;
  hours: string;
  blurb: string;
  services: LabourService[];
  active: boolean;
  placeholder: boolean;
  creating: boolean;
};

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function text(value: unknown, min: number, max: number): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (trimmed.length < min || trimmed.length > max) return null;
  return trimmed;
}

function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40);
}

export function kathmanduDate(offsetDays: number, now = new Date()): string {
  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kathmandu",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
  const [year, month, day] = today.split("-").map(Number);
  const shifted = new Date(Date.UTC(year, month - 1, day + offsetDays));
  return shifted.toISOString().slice(0, 10);
}

export function isBookableDay(iso: string, now = new Date()): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false;
  for (let offset = 0; offset <= 6; offset += 1) {
    if (kathmanduDate(offset, now) === iso) return true;
  }
  return false;
}

export function upcomingDays(count = 4, now = new Date()) {
  return Array.from({ length: count }, (_, index) => {
    const iso = kathmanduDate(index, now);
    const [year, month, day] = iso.split("-").map(Number);
    const label = new Date(Date.UTC(year, month - 1, day)).toLocaleDateString("en-GB", {
      weekday: "short",
      day: "numeric",
      month: "short",
      timeZone: "UTC",
    });
    return { iso, label };
  });
}

export function formatNepalPhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("977") && digits.length === 13) {
    return `+977 ${digits.slice(3, 5)} ${digits.slice(5)}`;
  }
  return phone;
}

export function telHref(phone: string): string {
  return `tel:+${phone.replace(/\D/g, "")}`;
}

function parseServices(
  value: unknown,
): { ok: true; value: LabourService[] } | { ok: false; error: string } {
  if (!Array.isArray(value) || value.length === 0) {
    return { ok: false, error: "Add at least one labour line." };
  }
  if (value.length > 12) return { ok: false, error: "A bay can list at most 12 labour lines." };
  const services: LabourService[] = [];
  const seen = new Set<string>();
  for (const row of value) {
    if (!row || typeof row !== "object") return { ok: false, error: "A labour line is invalid." };
    const item = row as Record<string, unknown>;
    const name = text(item.name, 2, 80);
    if (!name) return { ok: false, error: "Each labour line needs a name." };
    const detail = text(item.detail, 2, 240);
    if (!detail) return { ok: false, error: `Add a short detail for ${name}.` };
    const price = typeof item.price === "number" ? item.price : Number(item.price);
    if (!Number.isInteger(price) || price < 0 || price > 1_000_000) {
      return { ok: false, error: `Labour price for ${name} must be a whole number of rupees.` };
    }
    let id = typeof item.id === "string" ? item.id.trim().toLowerCase() : "";
    if (!SLUG_RE.test(id)) id = slugify(name);
    if (!id) return { ok: false, error: `Could not name the labour line ${name}.` };
    if (seen.has(id)) id = `${id}-${services.length + 1}`;
    seen.add(id);
    services.push({ id, name, price, detail });
  }
  return { ok: true, value: services };
}

export function parseGarageInput(
  input: unknown,
): { ok: true; value: GarageWrite } | { ok: false; error: string } {
  if (!input || typeof input !== "object") return { ok: false, error: "Garage details are missing." };
  const body = input as Record<string, unknown>;
  const slug = typeof body.slug === "string" ? body.slug.trim().toLowerCase() : "";
  if (!SLUG_RE.test(slug) || slug.length > 64) {
    return { ok: false, error: "Slug must be lowercase letters, numbers, and hyphens." };
  }
  const name = text(body.name, 2, 80);
  if (!name) return { ok: false, error: "Enter the bay name (2–80 characters)." };
  const town = text(body.town, 2, 80);
  if (!town) return { ok: false, error: "Enter the town." };
  const address = text(body.address, 2, 200);
  if (!address) return { ok: false, error: "Enter the address." };
  const phone = typeof body.phone === "string" ? normalizeNepalPhone(body.phone) : null;
  if (!phone) return { ok: false, error: "Enter a Nepal mobile for the bay, for example 98XXXXXXXX." };
  const whatsappSource =
    typeof body.whatsapp === "string" && body.whatsapp.trim() ? body.whatsapp : phone;
  const whatsapp = normalizeNepalPhone(whatsappSource);
  if (!whatsapp) {
    return { ok: false, error: "WhatsApp must be a Nepal mobile, or left blank to use the bay phone." };
  }
  const hours = text(body.hours, 2, 80);
  if (!hours) return { ok: false, error: "Enter the posted hours." };
  if (typeof body.blurb !== "string") return { ok: false, error: "Enter a short description." };
  const blurb = body.blurb.trim();
  if (blurb.length > 500) return { ok: false, error: "The description is too long." };
  if (typeof body.active !== "boolean") return { ok: false, error: "Choose whether the bay is active." };
  if (typeof body.placeholder !== "boolean") {
    return { ok: false, error: "Mark whether the phone is still a placeholder." };
  }
  const services = parseServices(body.services);
  if (!services.ok) return services;
  const creating = body.creating === true;
  return {
    ok: true,
    value: {
      slug,
      name,
      town,
      address,
      phone,
      whatsapp,
      hours,
      blurb,
      services: services.value,
      active: body.active,
      placeholder: body.placeholder,
      creating,
    },
  };
}

export type BookingWrite = {
  garageSlug: string;
  kind: BookingKind;
  serviceId: string;
  day: string;
  slot: string;
  name: string;
  phone: string;
  note: string;
};

export function parseBookingInput(
  input: unknown,
): { ok: true; value: BookingWrite } | { ok: false; error: string } {
  if (!input || typeof input !== "object") return { ok: false, error: "Booking details are missing." };
  const body = input as Record<string, unknown>;
  const garageSlug = typeof body.garageSlug === "string" ? body.garageSlug.trim().toLowerCase() : "";
  if (!SLUG_RE.test(garageSlug)) return { ok: false, error: "That bay is not open." };
  if (body.kind !== "slot" && body.kind !== "pickup" && body.kind !== "callback") {
    return { ok: false, error: "Choose a bay slot, pickup, or callback." };
  }
  const serviceId = typeof body.serviceId === "string" ? body.serviceId.trim() : "";
  if (!serviceId) return { ok: false, error: "Choose a labour line." };
  const name = text(body.name, 2, 80);
  if (!name) return { ok: false, error: "Enter your name (2–80 characters)." };
  const phone = typeof body.phone === "string" ? normalizeNepalPhone(body.phone) : null;
  if (!phone) return { ok: false, error: "Enter a Nepal mobile number, for example 98XXXXXXXX." };
  const note = typeof body.note === "string" ? body.note.trim() : "";
  if (note.length > 500) return { ok: false, error: "The note is too long." };
  const day = typeof body.day === "string" ? body.day.trim() : "";
  const slot = typeof body.slot === "string" ? body.slot.trim() : "";
  if (body.kind === "slot") {
    if (!isBookableDay(day)) return { ok: false, error: "Choose a day in the next week." };
    if (!slots.includes(slot as (typeof slots)[number])) {
      return { ok: false, error: "Choose one of the posted bay windows." };
    }
  }
  if (body.kind === "pickup") {
    if (!isBookableDay(day)) return { ok: false, error: "Choose a pickup day in the next week." };
    if (note.length < 8) return { ok: false, error: "Enter a pickup address with a landmark." };
  }
  return {
    ok: true,
    value: { garageSlug, kind: body.kind, serviceId, day, slot, name, phone, note },
  };
}

export function bookingWhenLabel(value: BookingWrite): string {
  if (value.kind === "slot") return `${value.day} · ${value.slot}`;
  if (value.kind === "pickup") return `${value.day} pickup`;
  return "Callback";
}

export type ApplicationWrite = {
  shopName: string;
  city: string;
  contactName: string;
  phone: string;
  note: string;
  steps: string[];
};

export function parseApplicationInput(
  input: unknown,
): { ok: true; value: ApplicationWrite } | { ok: false; error: string } {
  if (!input || typeof input !== "object") return { ok: false, error: "Application details are missing." };
  const body = input as Record<string, unknown>;
  const shopName = text(body.shopName, 2, 80);
  if (!shopName) return { ok: false, error: "Enter the workshop name." };
  const city = text(body.city, 2, 80);
  if (!city) return { ok: false, error: "Enter the city." };
  const contactName = text(body.contactName, 2, 80);
  if (!contactName) return { ok: false, error: "Enter a contact name." };
  const phone = typeof body.phone === "string" ? normalizeNepalPhone(body.phone) : null;
  if (!phone) return { ok: false, error: "Enter a Nepal mobile number, for example 98XXXXXXXX." };
  const note = typeof body.note === "string" ? body.note.trim() : "";
  if (note.length > 1000) return { ok: false, error: "The note is too long." };
  const steps = Array.isArray(body.steps)
    ? body.steps.filter((step): step is string => typeof step === "string")
    : [];
  const missing = brandSteps.filter((step) => !steps.includes(step.id));
  if (missing.length) {
    return { ok: false, error: "Tick every standard before requesting the sign." };
  }
  return {
    ok: true,
    value: {
      shopName,
      city,
      contactName,
      phone,
      note,
      steps: brandSteps.map((step) => step.id),
    },
  };
}

export function isBookingStatus(value: string): value is BookingStatus {
  return (BOOKING_STATUSES as string[]).includes(value);
}

export function isApplicationStatus(value: string): value is ApplicationStatus {
  return (APPLICATION_STATUSES as string[]).includes(value);
}
