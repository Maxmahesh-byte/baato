import { useRouter } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import {
  adminDeleteGarage,
  adminImportCatalogue,
  adminSaveGarage,
  adminSetApplicationStatus,
  adminSetBookingStatus,
  adminSetInquiryStatus,
} from "@/lib/admin.functions";
import {
  APPLICATION_STATUSES,
  BOOKING_STATUSES,
  defaultServices,
  type ApplicationRecord,
  type BookingRecord,
  type GarageRecord,
  type LabourService,
} from "@/lib/garages";
import { INQUIRY_STATUSES, type InquiryRecord } from "@/lib/checkout";
import { npr } from "@/lib/utils";

const field =
  "h-11 w-full rounded-xl border border-line bg-bg px-3 text-sm outline-none focus:border-copper";

type ServiceDraft = { id: string; name: string; price: string; detail: string };

type Draft = {
  slug: string;
  name: string;
  town: string;
  address: string;
  phone: string;
  whatsapp: string;
  hours: string;
  blurb: string;
  active: boolean;
  placeholder: boolean;
  creating: boolean;
  services: ServiceDraft[];
};

function servicesToDraft(services: LabourService[]): ServiceDraft[] {
  return services.map((service) => ({
    id: service.id,
    name: service.name,
    price: String(service.price),
    detail: service.detail,
  }));
}

function emptyDraft(): Draft {
  return {
    slug: "",
    name: "",
    town: "",
    address: "",
    phone: "",
    whatsapp: "",
    hours: "08:00-18:30",
    blurb: "",
    active: true,
    placeholder: true,
    creating: true,
    services: servicesToDraft(defaultServices),
  };
}

function draftFromGarage(garage: GarageRecord): Draft {
  return {
    slug: garage.slug,
    name: garage.name,
    town: garage.town,
    address: garage.address,
    phone: garage.phone,
    whatsapp: garage.whatsapp,
    hours: garage.hours,
    blurb: garage.blurb,
    active: garage.active,
    placeholder: garage.placeholder,
    creating: false,
    services: servicesToDraft(garage.services),
  };
}

export function GarageEditor({ garages }: { garages: GarageRecord[] }) {
  const router = useRouter();
  const [selected, setSelected] = useState<string>(garages[0]?.slug ?? "new");
  const [draft, setDraft] = useState<Draft>(() =>
    garages[0] ? draftFromGarage(garages[0]) : emptyDraft(),
  );
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  function choose(slug: string) {
    setSelected(slug);
    setMessage("");
    if (slug === "new") {
      setDraft(emptyDraft());
      return;
    }
    const garage = garages.find((item) => item.slug === slug);
    if (garage) setDraft(draftFromGarage(garage));
  }

  function patch(partial: Partial<Draft>) {
    setDraft((current) => ({ ...current, ...partial }));
  }

  function patchService(index: number, partial: Partial<ServiceDraft>) {
    setDraft((current) => ({
      ...current,
      services: current.services.map((service, i) => (i === index ? { ...service, ...partial } : service)),
    }));
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    const result = await adminSaveGarage({
      data: {
        ...draft,
        services: draft.services.map((service) => ({
          id: service.id,
          name: service.name,
          detail: service.detail,
          price: Number(service.price),
        })),
      },
    });
    setBusy(false);
    if (!result.ok) {
      setMessage(result.error);
      return;
    }
    setMessage(
      result.garage.placeholder
        ? "Saved. This bay is still marked as a placeholder number."
        : "Saved.",
    );
    setSelected(result.garage.slug);
    setDraft(draftFromGarage(result.garage));
    await router.invalidate();
  }

  async function remove() {
    if (draft.creating) return;
    if (!window.confirm(`Remove ${draft.name}? Bookings block this.`)) return;
    setBusy(true);
    setMessage("");
    const result = await adminDeleteGarage({ data: { slug: draft.slug } });
    setBusy(false);
    if (!result.ok) {
      setMessage(result.error);
      return;
    }
    setMessage("Bay removed.");
    choose("new");
    await router.invalidate();
  }

  return (
    <div className="mt-4 grid gap-4 lg:grid-cols-[240px_1fr]">
      <div className="grid content-start gap-2">
        <button
          type="button"
          onClick={() => choose("new")}
          className={`h-11 rounded-full border px-4 text-left text-sm ${selected === "new" ? "border-copper text-copper" : "border-line"}`}
        >
          New bay
        </button>
        {garages.map((garage) => (
          <button
            key={garage.slug}
            type="button"
            onClick={() => choose(garage.slug)}
            className={`rounded-2xl border px-4 py-3 text-left text-sm ${selected === garage.slug ? "border-copper" : "border-line"}`}
          >
            <span className="block font-medium">{garage.name}</span>
            <span className="text-muted">
              {garage.town}
              {garage.placeholder ? " · placeholder number" : ""}
              {garage.active ? "" : " · hidden"}
            </span>
          </button>
        ))}
      </div>
      <form onSubmit={(event) => void save(event)} className="grid gap-3 rounded-2xl border border-line bg-surface p-4">
        <h3 className="font-display text-3xl tracking-wide">
          {draft.creating ? "New bay" : draft.name}
        </h3>
        {draft.placeholder ? (
          <p className="rounded-xl border border-copper/40 bg-bg px-3 py-2 text-sm text-copper">
            Placeholder phone — replace it and clear the flag before customers rely on this number.
          </p>
        ) : null}
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="grid gap-1 text-sm">
            Slug
            <input
              value={draft.slug}
              disabled={!draft.creating}
              onChange={(event) => patch({ slug: event.target.value })}
              className={field}
              required
            />
          </label>
          <label className="grid gap-1 text-sm">
            Name
            <input
              value={draft.name}
              onChange={(event) => patch({ name: event.target.value })}
              className={field}
              required
            />
          </label>
          <label className="grid gap-1 text-sm">
            Town
            <input
              value={draft.town}
              onChange={(event) => patch({ town: event.target.value })}
              className={field}
              required
            />
          </label>
          <label className="grid gap-1 text-sm">
            Address
            <input
              value={draft.address}
              onChange={(event) => patch({ address: event.target.value })}
              className={field}
              required
            />
          </label>
          <label className="grid gap-1 text-sm">
            Phone
            <input
              value={draft.phone}
              onChange={(event) => patch({ phone: event.target.value })}
              className={field}
              required
            />
          </label>
          <label className="grid gap-1 text-sm">
            WhatsApp
            <input
              value={draft.whatsapp}
              onChange={(event) => patch({ whatsapp: event.target.value })}
              placeholder="Blank uses the bay phone"
              className={field}
            />
          </label>
          <label className="grid gap-1 text-sm sm:col-span-2">
            Hours
            <input
              value={draft.hours}
              onChange={(event) => patch({ hours: event.target.value })}
              className={field}
              required
            />
          </label>
        </div>
        <label className="grid gap-1 text-sm">
          Description
          <textarea
            value={draft.blurb}
            onChange={(event) => patch({ blurb: event.target.value })}
            rows={3}
            className="rounded-xl border border-line bg-bg px-3 py-2 text-sm outline-none focus:border-copper"
          />
        </label>
        <div className="flex flex-wrap gap-4 text-sm">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={draft.active}
              onChange={(event) => patch({ active: event.target.checked })}
            />
            Active on the site
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={draft.placeholder}
              onChange={(event) => patch({ placeholder: event.target.checked })}
            />
            Placeholder number
          </label>
        </div>
        <fieldset className="grid gap-3">
          <legend className="font-display text-2xl tracking-wide">Labour card</legend>
          {draft.services.map((service, index) => (
            <div key={`${service.id}-${index}`} className="grid gap-2 rounded-xl border border-line p-3 sm:grid-cols-[1fr_7rem_auto]">
              <label className="grid gap-1 text-sm">
                Name
                <input
                  value={service.name}
                  onChange={(event) => patchService(index, { name: event.target.value })}
                  className={field}
                />
              </label>
              <label className="grid gap-1 text-sm">
                NPR
                <input
                  inputMode="numeric"
                  value={service.price}
                  onChange={(event) => patchService(index, { price: event.target.value })}
                  className={field}
                />
              </label>
              <button
                type="button"
                className="h-11 self-end rounded-full border border-line px-3 text-sm"
                onClick={() =>
                  patch({ services: draft.services.filter((_, i) => i !== index) })
                }
              >
                Remove
              </button>
              <label className="grid gap-1 text-sm sm:col-span-3">
                Detail
                <input
                  value={service.detail}
                  onChange={(event) => patchService(index, { detail: event.target.value })}
                  className={field}
                />
              </label>
            </div>
          ))}
          <button
            type="button"
            className="h-11 justify-self-start rounded-full border border-line px-4 text-sm"
            onClick={() =>
              patch({
                services: [...draft.services, { id: "", name: "", price: "0", detail: "" }],
              })
            }
          >
            Add labour line
          </button>
        </fieldset>
        {message ? <p className="text-sm">{message}</p> : null}
        <div className="flex flex-wrap gap-2">
          <button
            type="submit"
            disabled={busy}
            className="h-11 rounded-full bg-copper px-5 text-sm font-medium text-white disabled:opacity-60"
          >
            {busy ? "Saving…" : "Save bay"}
          </button>
          {draft.creating ? null : (
            <button
              type="button"
              disabled={busy}
              onClick={() => void remove()}
              className="h-11 rounded-full border border-line px-5 text-sm disabled:opacity-60"
            >
              Remove bay
            </button>
          )}
        </div>
      </form>
    </div>
  );
}

export function BookingList({ bookings }: { bookings: BookingRecord[] }) {
  const router = useRouter();
  const [error, setError] = useState("");

  async function setStatus(id: string, status: string) {
    setError("");
    const result = await adminSetBookingStatus({ data: { id, status } });
    if (!result.ok) {
      setError(result.error);
      return;
    }
    await router.invalidate();
  }

  if (!bookings.length) return <p className="mt-4 text-sm text-muted">No bay requests yet.</p>;
  return (
    <ul className="mt-4 grid gap-3">
      {error ? <li className="text-sm text-copper">{error}</li> : null}
      {bookings.map((booking) => (
        <li key={booking.id} className="rounded-2xl border border-line bg-surface p-4 text-sm">
          <p className="font-display text-2xl tracking-wide">{booking.id}</p>
          <p className="mt-1">
            {booking.garageName} · {booking.kind} · {booking.serviceName} · {npr(booking.labourNpr)}
          </p>
          <p className="text-muted">
            {booking.whenLabel} · {booking.customerName} · {booking.phone}
          </p>
          {booking.note ? <p className="mt-1">{booking.note}</p> : null}
          <div className="mt-3 flex flex-wrap gap-2">
            {BOOKING_STATUSES.map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => void setStatus(booking.id, status)}
                className={`h-10 rounded-full border px-3 ${booking.status === status ? "border-copper text-copper" : "border-line text-muted"}`}
              >
                {status}
              </button>
            ))}
          </div>
        </li>
      ))}
    </ul>
  );
}

export function ApplicationList({ applications }: { applications: ApplicationRecord[] }) {
  const router = useRouter();
  const [error, setError] = useState("");

  async function setStatus(id: string, status: string) {
    setError("");
    const result = await adminSetApplicationStatus({ data: { id, status } });
    if (!result.ok) {
      setError(result.error);
      return;
    }
    await router.invalidate();
  }

  if (!applications.length) {
    return <p className="mt-4 text-sm text-muted">No franchise applications yet.</p>;
  }
  return (
    <ul className="mt-4 grid gap-3">
      {error ? <li className="text-sm text-copper">{error}</li> : null}
      {applications.map((application) => (
        <li key={application.id} className="rounded-2xl border border-line bg-surface p-4 text-sm">
          <p className="font-display text-2xl tracking-wide">{application.shopName}</p>
          <p className="mt-1 text-muted">
            {application.id} · {application.city} · {application.contactName} · {application.phone}
          </p>
          {application.note ? <p className="mt-1">{application.note}</p> : null}
          <p className="mt-1 text-muted">{application.steps.length} standards ticked</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {APPLICATION_STATUSES.map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => void setStatus(application.id, status)}
                className={`h-10 rounded-full border px-3 ${application.status === status ? "border-copper text-copper" : "border-line text-muted"}`}
              >
                {status}
              </button>
            ))}
          </div>
        </li>
      ))}
    </ul>
  );
}

export function InquiryList({ inquiries }: { inquiries: InquiryRecord[] }) {
  const router = useRouter();
  const [error, setError] = useState("");

  async function setStatus(id: string, status: string) {
    setError("");
    const result = await adminSetInquiryStatus({ data: { id, status } });
    if (!result.ok) {
      setError(result.error);
      return;
    }
    await router.invalidate();
  }

  if (!inquiries.length) return <p className="mt-4 text-sm text-muted">No contact notes yet.</p>;
  return (
    <ul className="mt-4 grid gap-3">
      {error ? <li className="text-sm text-copper">{error}</li> : null}
      {inquiries.map((inquiry) => (
        <li key={inquiry.id} className="rounded-2xl border border-line bg-surface p-4 text-sm">
          <p className="font-medium">
            {inquiry.name} · {inquiry.phone}
          </p>
          <p className="mt-2 whitespace-pre-wrap">{inquiry.note}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {INQUIRY_STATUSES.map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => void setStatus(inquiry.id, status)}
                className={`h-10 rounded-full border px-3 ${inquiry.status === status ? "border-copper text-copper" : "border-line text-muted"}`}
              >
                {status}
              </button>
            ))}
          </div>
        </li>
      ))}
    </ul>
  );
}

const IMPORT_TEMPLATE = `name,sku,category,vehicles,description,stock,cost_npr
Pulsar 150 chain kit,NAW-CH-150,chains,bajaj-pulsar-150,Chain and both sprockets for the Pulsar 150.,12,2000
`;

export function CatalogueImport() {
  const router = useRouter();
  const [csv, setCsv] = useState(IMPORT_TEMPLATE);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    const result = await adminImportCatalogue({ data: { csv } });
    setBusy(false);
    if (!result.ok) {
      setMessage(result.error);
      return;
    }
    const skipped = result.skipped.length ? ` Skipped unknown SKUs: ${result.skipped.join(", ")}.` : "";
    const prices = result.ignoredPrice ? " Price columns were ignored." : "";
    setMessage(`Saved ${result.updated} products.${skipped}${prices}`);
    await router.invalidate();
  }

  return (
    <form onSubmit={(event) => void submit(event)} className="mt-4 grid gap-3">
      <p className="max-w-2xl text-sm text-muted">
        New products need name, sku, category, vehicles, description, stock, and cost_npr or
        price_npr. The selling price is the supplier cost plus 20 percent. A file with only sku and
        stock still updates the cage. Supplier cost stays on the desk.
      </p>
      <textarea
        value={csv}
        onChange={(event) => setCsv(event.target.value)}
        rows={10}
        spellCheck={false}
        className="w-full rounded-2xl border border-line bg-surface p-4 font-mono text-sm"
      />
      <label className="text-sm text-muted">
        Or choose a .csv file
        <input
          type="file"
          accept=".csv,text/csv"
          className="mt-1 block w-full text-sm"
          onChange={async (event) => {
            const file = event.target.files?.[0];
            if (!file) return;
            setCsv(await file.text());
          }}
        />
      </label>
      <button
        type="submit"
        disabled={busy}
        className="h-12 w-fit rounded-full bg-copper px-6 text-sm font-medium text-white disabled:opacity-60"
      >
        {busy ? "Importing…" : "Update cage stock"}
      </button>
      {message ? <p className="text-sm">{message}</p> : null}
    </form>
  );
}
