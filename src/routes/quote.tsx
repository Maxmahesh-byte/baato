import { createFileRoute, getRouteApi, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { vehicleBySlug, vehicles } from "@/lib/catalog";
import { trackDemand } from "@/lib/demand";
import { whatsappHref } from "@/lib/checkout";
import { seoRobots } from "@/lib/request-host";
import { abs } from "@/lib/site";
import {
  formatWhatsappDisplay,
  quoteMailto,
  quoteWhatsappMessage,
  type QuoteDraft,
} from "@/lib/whatsapp";

const rootRoute = getRouteApi("__root__");

export const Route = createFileRoute("/quote")({
  head: () => ({
    meta: [
      { title: "Photo quote for a part — Nepal Auto World" },
      {
        name: "description",
        content:
          "Ask Nepal Auto World for a part quote on WhatsApp or email. Add the vehicle details, then attach a photo of the part, chassis plate, or Bluebook.",
      },
      { name: "robots", content: seoRobots("index,follow") },
    ],
    links: [{ rel: "canonical", href: abs("/quote") }],
  }),
  component: QuotePage,
});

function QuotePage() {
  const { contactEmail, whatsappE164 } = rootRoute.useLoaderData();
  const search = Route.useSearch() as {
    part?: string;
    vehicle?: string;
    sku?: string;
  };
  const listedVehicle = search.vehicle ? vehicleBySlug(search.vehicle)?.name ?? search.vehicle : "";
  const listedPart = [search.part, search.sku ? `part number ${search.sku}` : ""].filter(Boolean).join(", ");
  const [draft, setDraft] = useState<QuoteDraft>({
    vehicle: listedVehicle || vehicles[0]?.name || "",
    year: "",
    part: listedPart,
    photoKind: "part",
  });
  const message = useMemo(() => quoteWhatsappMessage(draft), [draft]);
  const vehicleSlug =
    vehicles.find((vehicle) => vehicle.name === draft.vehicle)?.slug ??
    search.vehicle ??
    "general";

  return (
    <main className="mx-auto max-w-3xl px-4 py-12">
      <p className="text-xs uppercase tracking-[0.18em] text-copper">Quote</p>
      <h1 className="mt-2 font-display text-5xl tracking-wide">Request a photo quote</h1>
      <p className="mt-3 text-muted">
        Fill in what you know, open WhatsApp or email, and attach the photo there. Cover personal
        details if you send a Bluebook.
      </p>
      <form className="mt-8 grid gap-4 rounded-2xl border border-line bg-surface p-5 shadow-sm" onSubmit={(event) => event.preventDefault()}>
        <label className="grid gap-1 text-sm">
          Vehicle
          <select
            value={draft.vehicle}
            onChange={(event) => setDraft((current) => ({ ...current, vehicle: event.target.value }))}
            className="h-12 rounded-xl border border-line bg-white px-3"
          >
            {vehicles.map((vehicle) => (
              <option key={vehicle.slug} value={vehicle.name}>
                {vehicle.name}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-1 text-sm">
          Year
          <input
            value={draft.year}
            onChange={(event) => setDraft((current) => ({ ...current, year: event.target.value }))}
            className="h-12 rounded-xl border border-line bg-white px-3"
            placeholder="2019"
          />
        </label>
        <label className="grid gap-1 text-sm">
          Part, OEM number, or workshop name
          <input
            value={draft.part}
            onChange={(event) => setDraft((current) => ({ ...current, part: event.target.value }))}
            className="h-12 rounded-xl border border-line bg-white px-3"
            placeholder="Front pads, shocker, or 16510-84M00"
          />
        </label>
        <fieldset className="grid gap-2 text-sm">
          <legend>Photo you will attach</legend>
          {(
            [
              ["part", "Old part"],
              ["chassis", "Chassis / VIN plate"],
              ["bluebook", "Bluebook vehicle page"],
            ] as const
          ).map(([value, label]) => (
            <label key={value} className="flex items-center gap-2">
              <input
                type="radio"
                name="photoKind"
                checked={draft.photoKind === value}
                onChange={() => setDraft((current) => ({ ...current, photoKind: value }))}
              />
              {label}
            </label>
          ))}
        </fieldset>
      </form>
      <pre className="mt-6 overflow-x-auto rounded-2xl border border-line bg-bg p-4 text-sm whitespace-pre-wrap">
        {message}
      </pre>
      <div className="mt-6 flex flex-wrap gap-3">
        <a
          href={whatsappHref(whatsappE164, message)}
          className="inline-flex h-12 items-center rounded-full bg-[#128C7E] px-5 text-sm font-semibold text-white"
          onClick={() => {
            trackDemand("quote_request", vehicleSlug, "whatsapp");
            trackDemand("wa_click", "general", "whatsapp");
          }}
        >
          Open WhatsApp {formatWhatsappDisplay(whatsappE164)}
        </a>
        {contactEmail ? (
          <a
            href={quoteMailto(contactEmail, draft)}
            className="inline-flex h-12 items-center rounded-full border border-line px-5 text-sm font-medium"
            onClick={() => {
              trackDemand("quote_request", vehicleSlug, "email");
              trackDemand("email_click", "general", "email");
            }}
          >
            Email {contactEmail}
          </a>
        ) : null}
        <Link to="/guides/$slug" params={{ slug: "ask-with-a-photo" }} className="inline-flex h-12 items-center text-sm text-copper">
          Photo tips
        </Link>
      </div>
    </main>
  );
}
