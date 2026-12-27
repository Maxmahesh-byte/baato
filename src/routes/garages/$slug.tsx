import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { Phone } from "lucide-react";
import { useState } from "react";
import { JsonLd } from "@/components/json-ld";
import { Honeypot } from "@/components/honeypot";
import { BayPhoto } from "@/components/bay-photo";
import { loadPublicGarage, submitBooking } from "@/lib/garage.functions";
import { garagePhoto } from "@/lib/garage-photos";
import {
  formatNepalPhone,
  slots,
  telHref,
  upcomingDays,
  type BookingKind,
  type PublicGarage,
} from "@/lib/garages";
import { whatsappHref } from "@/lib/checkout";
import { seoRobots } from "@/lib/request-host";
import { abs, SITE } from "@/lib/site";
import { npr } from "@/lib/utils";

export const Route = createFileRoute("/garages/$slug")({
  loader: async ({ params }) => {
    const garage = await loadPublicGarage({ data: params.slug });
    if (!garage) throw notFound();
    return { garage };
  },
  head: ({ loaderData }) => {
    const garage = loaderData?.garage;
    if (!garage) return { meta: [{ title: `Garage — ${SITE.name}` }] };
    return {
      meta: [
        { title: `${garage.name} — book a time` },
        { name: "description", content: garage.blurb },
        { name: "robots", content: seoRobots("index,follow") },
      ],
      links: [{ rel: "canonical", href: abs(`/garages/${garage.slug}`) }],
    };
  },
  notFoundComponent: () => (
    <main className="mx-auto max-w-3xl px-4 py-16">
      <h1 className="font-display text-4xl">That garage is not listed</h1>
      <Link to="/garages" className="mt-4 inline-block text-copper">
        All garages
      </Link>
    </main>
  ),
  component: GaragePage,
});

const methods: { id: BookingKind | "whatsapp" | "call"; label: string }[] = [
  { id: "slot", label: "Bay slot" },
  { id: "pickup", label: "Pickup" },
  { id: "callback", label: "Call me" },
  { id: "whatsapp", label: "WhatsApp" },
  { id: "call", label: "Call now" },
];

function GaragePage() {
  const { garage } = Route.useLoaderData();
  return (
    <main>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "AutoRepair",
          name: garage.name,
          url: abs(`/garages/${garage.slug}`),
          telephone: `+${garage.phone}`,
          description: garage.blurb,
          parentOrganization: { "@type": "Organization", name: SITE.legal },
          address: {
            "@type": "PostalAddress",
            streetAddress: garage.address,
            addressLocality: garage.town,
            addressCountry: "NP",
          },
        }}
      />
      <section className="bg-navy text-white">
        <div className="mx-auto grid max-w-6xl items-center gap-8 px-4 py-10 lg:grid-cols-[1.05fr_0.95fr]">
          <div>
            <p className="inline-flex rounded-full bg-amber px-2.5 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-navy">
              {garage.town}
            </p>
            <p className="mt-4 font-display text-lg tracking-wide text-white/80">Nepal Auto World Garage</p>
            <h1 className="mt-1 font-display text-5xl tracking-wide">{garage.name}</h1>
            <p className="mt-3 max-w-xl text-sm text-white/75">{garage.blurb}</p>
            <p className="mt-2 text-sm text-white/70">
              {garage.address} · {garage.hours} · {formatNepalPhone(garage.phone)}
            </p>
            <p className="mt-3 text-sm text-white/80">
              Labour from {npr(Math.min(...garage.services.map((item) => item.price)))}. Parts are
              billed separately.
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <a
                href="#book"
                className="inline-flex h-12 items-center rounded-full bg-copper px-5 text-sm font-semibold text-white"
              >
                Book a time
              </a>
              <a
                href={telHref(garage.phone)}
                className="inline-flex h-12 items-center gap-2 rounded-full border border-white/25 px-5 text-sm font-medium text-white"
              >
                <Phone className="size-4" />
                Call
              </a>
            </div>
          </div>
          <div className="overflow-hidden rounded-2xl border border-white/10 shadow-sm">
            <BayPhoto photo={garagePhoto(garage.slug)} />
          </div>
        </div>
      </section>
      <div id="book" className="mx-auto max-w-3xl px-4 py-12">
        <BookingForm garage={garage} />
      </div>
    </main>
  );
}

function BookingForm({ garage }: { garage: PublicGarage }) {
  const [job, setJob] = useState(garage.services[0]?.id ?? "");
  const [method, setMethod] = useState<(typeof methods)[number]["id"]>("slot");
  const days = upcomingDays();
  const [day, setDay] = useState(days[0]?.iso ?? "");
  const [slot, setSlot] = useState<string>(slots[0]);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const service = garage.services.find((item) => item.id === job) ?? garage.services[0];
  const taken = new Set(
    garage.takenSlots.filter((label) => label.startsWith(`${day} · `)).map((label) => label.split(" · ")[1]),
  );

  async function send(kind: BookingKind, note: string, website: string) {
    if (!service) return;
    setBusy(true);
    setError("");
    setMessage("");
    const result = await submitBooking({
      data: {
        garageSlug: garage.slug,
        kind,
        serviceId: service.id,
        day,
        slot,
        name,
        phone,
        note,
        website,
      },
    });
    setBusy(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setMessage(
      `${result.id} is with ${result.garageName}. ${result.whenLabel}. The garage will confirm on ${phone.trim()}.`,
    );
  }

  const text = service
    ? `${garage.name}: book ${service.name} (${npr(service.price)} labour). I will send the vehicle model.`
    : garage.name;

  return (
    <>
      <fieldset className="mt-8">
        <legend className="font-display text-2xl tracking-wide">Labour prices</legend>
        <div className="mt-3 grid gap-2">
          {garage.services.map((item) => (
            <label key={item.id} className="flex cursor-pointer items-start gap-3 rounded-2xl border border-line bg-surface p-4">
              <input
                type="radio"
                name="job"
                className="mt-1 accent-copper"
                checked={job === item.id}
                onChange={() => setJob(item.id)}
              />
              <span>
                <span className="block font-medium">
                  {item.name} · {npr(item.price)}
                </span>
                <span className="text-sm text-muted">{item.detail}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="mt-8 flex flex-wrap gap-2" role="tablist" aria-label="How to book">
        {methods.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={method === item.id}
            onClick={() => {
              setMethod(item.id);
              setError("");
            }}
            className={`h-11 rounded-full border px-4 text-sm ${method === item.id ? "border-copper text-copper" : "border-line text-muted"}`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {message ? (
        <p className="mt-4 rounded-2xl border border-line bg-surface p-4 text-sm">{message}</p>
      ) : null}
      {error ? <p className="mt-4 text-sm text-copper">{error}</p> : null}

      {method === "slot" ? (
        <form
          className="relative mt-4 grid gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            void send("slot", "", String(new FormData(event.currentTarget).get("website") ?? ""));
          }}
        >
          <Honeypot />
          <p className="text-sm text-muted">This time is kept for your job. Two jobs are not booked in the same slot.</p>
          <div className="flex flex-wrap gap-2">
            {days.map((item) => (
              <button
                key={item.iso}
                type="button"
                onClick={() => setDay(item.iso)}
                className={`h-11 rounded-full border px-4 text-sm ${day === item.iso ? "border-copper text-fg" : "border-line text-muted"}`}
              >
                {item.label}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            {slots.map((item) => (
              <button
                key={item}
                type="button"
                disabled={taken.has(item)}
                onClick={() => setSlot(item)}
                className={`h-11 rounded-full border px-4 text-sm disabled:opacity-40 ${slot === item ? "border-copper text-fg" : "border-line text-muted"}`}
              >
                {taken.has(item) ? `${item} taken` : item}
              </button>
            ))}
          </div>
          <ContactFields name={name} phone={phone} setName={setName} setPhone={setPhone} />
          <button type="submit" disabled={busy} className="h-12 rounded-full bg-copper text-sm font-medium text-white disabled:opacity-60">
            {busy ? "Booking…" : "Book this time"}
          </button>
        </form>
      ) : null}

      {method === "pickup" ? (
        <form
          className="relative mt-4 grid gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            void send("pickup", address.trim(), String(new FormData(event.currentTarget).get("website") ?? ""));
          }}
        >
          <Honeypot />
          <p className="text-sm text-muted">
            The garage collects the vehicle in town and brings it back after the job. Labour is the price above. Parts are extra. Pickup outside the area is quoted when they call.
          </p>
          <label className="grid gap-1 text-sm">
            Pickup address
            <input
              required
              value={address}
              onChange={(event) => setAddress(event.target.value)}
              className="h-12 rounded-xl border border-line bg-surface px-3"
            />
          </label>
          <label className="grid gap-1 text-sm">
            Day
            <select
              value={day}
              onChange={(event) => setDay(event.target.value)}
              className="h-12 rounded-xl border border-line bg-surface px-3"
            >
              {days.map((item) => (
                <option key={item.iso} value={item.iso}>
                  {item.label}
                </option>
              ))}
            </select>
          </label>
          <ContactFields name={name} phone={phone} setName={setName} setPhone={setPhone} />
          <button type="submit" disabled={busy} className="h-12 rounded-full bg-copper text-sm font-medium text-white disabled:opacity-60">
            {busy ? "Sending…" : "Request pickup"}
          </button>
        </form>
      ) : null}

      {method === "callback" ? (
        <form
          className="relative mt-4 grid gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            void send("callback", "", String(new FormData(event.currentTarget).get("website") ?? ""));
          }}
        >
          <Honeypot />
          <p className="text-sm text-muted">Leave your number. The garage will call to agree the job.</p>
          <ContactFields name={name} phone={phone} setName={setName} setPhone={setPhone} />
          <button type="submit" disabled={busy} className="h-12 rounded-full bg-copper text-sm font-medium text-white disabled:opacity-60">
            {busy ? "Sending…" : "Ask for a callback"}
          </button>
        </form>
      ) : null}

      {method === "whatsapp" ? (
        <p className="mt-4">
          <a
            href={whatsappHref(garage.whatsapp, text)}
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-12 items-center rounded-full bg-copper px-6 text-sm font-medium text-white"
          >
            Open WhatsApp
          </a>
        </p>
      ) : null}

      {method === "call" ? (
        <p className="mt-4">
          <a href={telHref(garage.phone)} className="inline-flex h-12 items-center rounded-full bg-copper px-6 text-sm font-medium text-white">
            Call the garage
          </a>
        </p>
      ) : null}
    </>
  );
}

function ContactFields({
  name,
  phone,
  setName,
  setPhone,
}: {
  name: string;
  phone: string;
  setName: (value: string) => void;
  setPhone: (value: string) => void;
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <label className="grid gap-1 text-sm">
        Name
        <input
          required
          value={name}
          onChange={(event) => setName(event.target.value)}
          className="h-12 rounded-xl border border-line bg-surface px-3"
        />
      </label>
      <label className="grid gap-1 text-sm">
        Phone
        <input
          required
          type="tel"
          value={phone}
          onChange={(event) => setPhone(event.target.value)}
          placeholder="98XXXXXXXX"
          className="h-12 rounded-xl border border-line bg-surface px-3"
        />
      </label>
    </div>
  );
}
