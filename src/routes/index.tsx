import { createFileRoute, getRouteApi, Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowRight,
  BatteryCharging,
  CircleDot,
  Disc3,
  Droplets,
  Filter,
  Lightbulb,
  Search,
  ShieldCheck,
  Wrench,
  Zap,
} from "lucide-react";
import { useMemo, useState } from "react";
import { BayPhoto } from "@/components/bay-photo";
import { JsonLd } from "@/components/json-ld";
import { PartCard } from "@/components/part-card";
import { SavedVehicleForm } from "@/components/saved-vehicle";
import {
  finderVehicles,
  HOME_BRANDS,
  HOME_VEHICLE_SLUGS,
  vehicleBySlug,
  vehicles,
  type FinderTab,
} from "@/lib/catalog";
import { listGarageIndex } from "@/lib/garage.functions";
import { getStorefrontFeatured } from "@/lib/storefront.functions";
import { garagePhoto, HERO_BAY } from "@/lib/garage-photos";
import { seoRobots } from "@/lib/request-host";
import { homeJsonLd } from "@/lib/seo";
import { abs, SITE } from "@/lib/site";
import { npr } from "@/lib/utils";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Nepal Auto World — motorcycle and car parts" },
      {
        name: "description",
        content:
          "Find motorcycle, car, and EV parts by vehicle. Cash on delivery across Nepal. Ask on WhatsApp or send a photo quote if the listing is not in the catalog yet.",
      },
      { name: "robots", content: seoRobots("index,follow") },
    ],
    links: [{ rel: "canonical", href: abs("/") }],
  }),
  loader: async () => ({ garages: await listGarageIndex(), parts: await getStorefrontFeatured() }),
  component: Home,
});

const HOME_GARAGE_ORDER = ["koteshwor", "pokhara", "butwal"];

function garageBadge(garage: { slug: string; town: string }) {
  if (garage.slug === "koteshwor") return "Koteshwor / Kathmandu";
  return garage.town;
}

const faqs = [
  {
    q: "When will the part arrive?",
    a: "We confirm the delivery time by phone when you order.",
  },
  {
    q: "How do I know the part fits?",
    a: "Each part page names the model and the size that matters, such as chain pitch, thread, or filter height. If two versions of a model need different parts, they are listed separately. If you are not sure, ask before you order.",
  },
  {
    q: "Are these genuine parts?",
    a: "We sell quality aftermarket parts in the correct size for the model. They are not sold as genuine manufacturer parts.",
  },
];

const TABS: { id: FinderTab; label: string }[] = [
  { id: "bike", label: "Bike" },
  { id: "scooter", label: "Scooter" },
  { id: "car", label: "Car" },
  { id: "ev", label: "EV" },
];

const CATEGORY_TILES = [
  { label: "Brakes", to: "/category/$slug" as const, slug: "brakes", icon: Disc3, tone: "bg-[#E1251B]" },
  { label: "Engine oil", to: "/parts" as const, search: { q: "oil" }, icon: Droplets, tone: "bg-[#0B1F3A]" },
  { label: "Filters", to: "/category/$slug" as const, slug: "filters", icon: Filter, tone: "bg-[#1D4E89]" },
  { label: "Tyres", to: "/parts/$slug" as const, slug: "tyres-price-in-nepal", icon: CircleDot, tone: "bg-[#B45309]" },
  { label: "Batteries", to: "/parts" as const, search: { q: "battery" }, icon: BatteryCharging, tone: "bg-[#0F766E]" },
  { label: "Lights", to: "/parts/$slug" as const, slug: "headlight-price-in-nepal", icon: Lightbulb, tone: "bg-[#C2410C]" },
  { label: "Chains", to: "/category/$slug" as const, slug: "chains", icon: Wrench, tone: "bg-[#9F1239]" },
  { label: "EV parts", to: "/ev-parts" as const, icon: Zap, tone: "bg-[#0369A1]" },
];

const rootRoute = getRouteApi("__root__");

function Home() {
  const navigate = useNavigate();
  const { garages, parts: catalog } = Route.useLoaderData();
  const { contactEmail } = rootRoute.useLoaderData();
  const [tab, setTab] = useState<FinderTab>("bike");
  const options = useMemo(() => finderVehicles(tab), [tab]);
  const [vehicle, setVehicle] = useState(options[0]?.slug ?? vehicles[0].slug);
  const featured = catalog.slice(0, 4);
  const homeVehicles = HOME_VEHICLE_SLUGS.map((slug) => vehicleBySlug(slug)).filter(
    (vehicle): vehicle is NonNullable<typeof vehicle> => Boolean(vehicle),
  );
  const partnerGarages = [...garages].sort((a, b) => {
    const left = HOME_GARAGE_ORDER.indexOf(a.slug);
    const right = HOME_GARAGE_ORDER.indexOf(b.slug);
    return (left === -1 ? 99 : left) - (right === -1 ? 99 : right);
  });

  function chooseTab(next: FinderTab) {
    const nextOptions = finderVehicles(next);
    setTab(next);
    setVehicle(nextOptions[0]?.slug ?? vehicles[0].slug);
  }

  return (
    <main className="pb-20 lg:pb-0">
      <JsonLd data={homeJsonLd(faqs, contactEmail)} />
      <section className="bg-navy text-white">
        <div className="mx-auto grid max-w-6xl items-center gap-8 px-4 py-10 lg:grid-cols-[1.05fr_0.95fr] lg:py-14">
          <div>
            <p className="inline-flex rounded-full bg-amber px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-navy">
              Kathmandu parts shop
            </p>
            <h1 className="mt-4 max-w-xl font-display text-5xl leading-[0.95] tracking-wide text-white sm:text-6xl">
              Parts for bikes, scooters, cars and EVs in Nepal
            </h1>
            <p className="mt-4 max-w-lg text-base text-white/80">
              Choose your vehicle and see the parts listed for it. Some listings show a price.
              Others are price on request. Pay cash on delivery when a part can be ordered.
            </p>
            <form
              id="find-parts"
              className="mt-6 rounded-2xl border border-white/10 bg-white p-4 text-navy shadow-sm"
              onSubmit={(e) => {
                e.preventDefault();
                void navigate({ to: "/parts", search: { vehicle, q: undefined, cat: undefined } });
              }}
            >
              <div className="grid grid-cols-4 gap-1 rounded-xl bg-bg p-1" role="tablist" aria-label="Vehicle type">
                {TABS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={tab === item.id}
                    onClick={() => chooseTab(item.id)}
                    className={`h-10 rounded-lg text-sm font-medium ${
                      tab === item.id ? "bg-navy text-white" : "text-muted hover:text-navy"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
              <label className="sr-only" htmlFor="fit">
                Choose your vehicle
              </label>
              <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                <select
                  id="fit"
                  value={vehicle}
                  onChange={(e) => setVehicle(e.target.value)}
                  className="h-12 flex-1 rounded-full border border-line bg-white px-4 text-sm text-navy"
                >
                  {options.map((v) => (
                    <option key={v.slug} value={v.slug}>
                      {v.name}
                    </option>
                  ))}
                </select>
                <button
                  type="submit"
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-copper px-6 text-sm font-semibold text-white"
                >
                  Find parts <ArrowRight className="size-4" />
                </button>
              </div>
            </form>
          </div>
          <div className="overflow-hidden rounded-3xl border border-white/10 shadow-sm">
            <BayPhoto photo={HERO_BAY} />
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-10">
        <h2 className="font-display text-4xl tracking-wide">Shop by part</h2>
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {CATEGORY_TILES.map((tile) => {
            const Icon = tile.icon;
            const inner = (
              <>
                <span className={`inline-flex size-11 items-center justify-center rounded-xl text-white ${tile.tone}`}>
                  <Icon className="size-5" />
                </span>
                <span className="mt-3 block font-display text-2xl tracking-wide">{tile.label}</span>
              </>
            );
            const className =
              "rounded-2xl border border-line bg-surface p-4 shadow-sm hover:border-copper";
            if (tile.to === "/category/$slug") {
              return (
                <Link key={tile.label} to="/category/$slug" params={{ slug: tile.slug }} className={className}>
                  {inner}
                </Link>
              );
            }
            if (tile.to === "/parts/$slug") {
              return (
                <Link key={tile.label} to="/parts/$slug" params={{ slug: tile.slug }} className={className}>
                  {inner}
                </Link>
              );
            }
            if (tile.to === "/ev-parts") {
              return (
                <Link key={tile.label} to="/ev-parts" className={className}>
                  {inner}
                </Link>
              );
            }
            return (
              <Link
                key={tile.label}
                to="/parts"
                search={{ q: tile.search.q, vehicle: undefined, cat: undefined }}
                className={className}
              >
                {inner}
              </Link>
            );
          })}
        </div>
      </section>

      <section className="border-y border-line bg-white">
        <div className="mx-auto max-w-6xl px-4 py-8">
          <h2 className="font-display text-3xl tracking-wide">Popular Nepal vehicle brands</h2>
          <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
            {HOME_BRANDS.map((brand) => (
              <Link
                key={brand}
                to="/parts"
                search={{ q: brand, vehicle: undefined, cat: undefined }}
                className="shrink-0 rounded-full border border-line bg-bg px-4 py-2 text-sm font-medium text-navy hover:border-copper"
              >
                {brand}
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-10">
        <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="rounded-2xl bg-navy p-6 text-white shadow-sm">
            <p className="text-xs uppercase tracking-[0.18em] text-amber">Need a part?</p>
            <h2 className="mt-2 font-display text-3xl tracking-wide">Send a photo quote</h2>
            <p className="mt-2 text-sm text-white/80">
              Tell us the vehicle and the part, then attach a photo of the old part in WhatsApp or
              email.
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              <Link to="/quote" className="inline-flex h-11 items-center rounded-full bg-copper px-4 text-sm font-semibold text-white">
                Photo quote
              </Link>
              <Link to="/ev-parts" className="inline-flex h-11 items-center rounded-full border border-white/20 px-4 text-sm text-white">
                EV parts
              </Link>
              <Link to="/guides" className="inline-flex h-11 items-center text-sm text-amber">
                Maintenance guides
              </Link>
            </div>
          </div>
          <SavedVehicleForm />
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-12">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-4xl tracking-wide">Popular parts</h2>
            <p className="mt-2 max-w-2xl text-sm text-muted">
              Browse listed parts by vehicle. If a listing says price on request, ask on WhatsApp
              or send a quote. Cash on delivery applies when a part has a price.
            </p>
          </div>
          <Link to="/parts" search={{}} className="text-sm font-medium text-copper">
            All parts
          </Link>
        </div>
        <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {featured.length ? (
            featured.map((part) => (
              <div key={part.slug} className="min-w-0">
                <PartCard part={part} />
              </div>
            ))
          ) : (
            <div className="overflow-hidden rounded-2xl border border-line bg-surface shadow-sm sm:col-span-2 lg:col-span-4">
              <div className="grid md:grid-cols-[220px_1fr]">
                <img src="/media/chain.jpg" alt="" width={440} height={330} className="h-40 w-full object-cover md:h-full" />
                <div className="p-6">
                  <h3 className="font-display text-3xl tracking-wide">Looking for a part?</h3>
                  <p className="mt-2 text-sm text-muted">
                    Search the catalog by model or part number. If you do not see it, send a photo
                    quote with the vehicle and the part you need.
                  </p>
                  <div className="mt-4 flex flex-wrap gap-3">
                    <Link to="/parts" search={{}} className="inline-flex h-11 items-center rounded-full bg-copper px-4 text-sm font-semibold text-white">
                      Open catalog
                    </Link>
                    <Link to="/quote" className="inline-flex h-11 items-center rounded-full border border-line px-4 text-sm">
                      Photo quote
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      <section id="partner-garages" className="bg-white">
        <div className="mx-auto max-w-6xl px-4 py-12">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-copper">Garages</p>
              <h2 className="mt-2 font-display text-4xl tracking-wide">Workshops can apply to join.</h2>
              <p className="mt-2 max-w-2xl text-sm text-muted">
                Garages are listed here after they join. Labour prices are on the garage page. Parts
                are billed separately.
              </p>
            </div>
            <Link to="/garages" className="text-sm font-medium text-copper">
              View all garages
            </Link>
          </div>
          {partnerGarages.length === 0 ? (
            <p className="mt-8 text-sm text-muted">No bays are open right now.</p>
          ) : (
            <div className="mt-8 grid gap-5 md:grid-cols-3">
              {partnerGarages.map((garage) => (
                <article
                  key={garage.slug}
                  className="overflow-hidden rounded-2xl border border-line bg-surface shadow-sm"
                >
                  <div className="flex items-center gap-2 bg-navy px-4 py-3 text-white">
                    <span className="h-8 w-1.5 rounded-full bg-copper" />
                    <p className="font-display text-lg tracking-wide">Nepal Auto World Garage</p>
                  </div>
                  <BayPhoto photo={garagePhoto(garage.slug)} />
                  <div className="p-5">
                    <p className="inline-flex rounded-full bg-amber px-2.5 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-navy">
                      {garageBadge(garage)}
                    </p>
                    <h3 className="mt-3 font-display text-3xl tracking-wide">
                      <Link to="/garages/$slug" params={{ slug: garage.slug }} className="hover:text-copper">
                        {garage.name}
                      </Link>
                    </h3>
                    <p className="mt-2 text-sm text-muted">
                      {garage.address} · {garage.hours}
                    </p>
                    <p className="mt-3 text-sm font-medium text-navy">
                      Labour from {npr(garage.labourFrom)}. Parts are billed separately.
                    </p>
                    <div className="mt-4 flex flex-wrap gap-2">
                      <Link
                        to="/garages/$slug"
                        params={{ slug: garage.slug }}
                        className="inline-flex h-11 items-center rounded-full bg-copper px-4 text-sm font-semibold text-white"
                      >
                        Book a time
                      </Link>
                      <Link
                        to="/garages/$slug"
                        params={{ slug: garage.slug }}
                        className="inline-flex h-11 items-center rounded-full border border-line px-4 text-sm font-medium text-navy"
                      >
                        Branch page
                      </Link>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
          <div className="mt-8 flex flex-col gap-4 rounded-2xl bg-navy px-5 py-6 text-white sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-amber">Workshops</p>
              <h3 className="mt-1 font-display text-3xl tracking-wide">
                Own a workshop? Join the Nepal Auto World network
              </h3>
              <p className="mt-2 max-w-2xl text-sm text-white/75">
                If you already run a workshop, you can apply to use the {SITE.garage} name. Labour
                prices stay as listed, and the customer leaves with a written job.
              </p>
            </div>
            <Link
              to="/garages/join"
              className="inline-flex h-12 shrink-0 items-center justify-center rounded-full bg-copper px-6 text-sm font-semibold text-white"
            >
              Apply to join
            </Link>
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-4 px-4 py-12 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            icon: ShieldCheck,
            t: "Cash on delivery",
            d: "Pay when the part arrives.",
          },
          {
            icon: Search,
            t: "Valley delivery",
            d: "NPR 150 in Kathmandu Valley, free from NPR 5,000.",
          },
          {
            icon: BatteryCharging,
            t: "WhatsApp and photo quotes",
            d: "Send the model and a photo of the old part if you are not sure of the size.",
          },
          {
            icon: Wrench,
            t: "Workshop names welcome",
            d: "Search shocker, clutch plate, head gasket, or an OEM number with or without hyphens.",
          },
        ].map((item) => (
          <div key={item.t} className="rounded-2xl border border-line bg-surface p-5 shadow-sm">
            <item.icon className="size-5 text-copper" />
            <h2 className="mt-3 font-display text-2xl tracking-wide">{item.t}</h2>
            <p className="mt-2 text-sm text-muted">{item.d}</p>
          </div>
        ))}
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 className="font-display text-4xl tracking-wide">Parts by vehicle</h2>
          <Link to="/vehicles" className="text-sm font-medium text-copper">
            See all vehicles
          </Link>
        </div>
        <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {homeVehicles.map((v) => (
            <li key={v.slug}>
              <Link
                to="/vehicles/$slug"
                params={{ slug: v.slug }}
                className="flex items-center gap-3 overflow-hidden rounded-2xl border border-line bg-surface hover:border-copper"
              >
                <img src={v.image} alt="" width={160} height={120} className="h-20 w-24 object-cover" />
                <span className="pr-4">
                  <span className="block text-xs uppercase tracking-[0.16em] text-muted">
                    {v.ev ? "EV" : v.kind}
                  </span>
                  <span className="font-display text-2xl tracking-wide">{v.name}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-4">
        <Link to="/nepal" className="block rounded-2xl border border-line bg-surface p-6 hover:border-copper">
          <p className="text-xs uppercase tracking-[0.18em] text-copper">Delivery</p>
          <h2 className="mt-2 font-display text-3xl tracking-wide">Delivery across Nepal</h2>
          <p className="mt-2 text-sm text-muted">
            We deliver to towns across Nepal. We confirm the delivery time by phone when you order.
          </p>
        </Link>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-8">
        <h2 className="font-display text-4xl tracking-wide">Common questions</h2>
        <dl className="mt-6 divide-y divide-line border-y border-line">
          {faqs.map((f) => (
            <div key={f.q} className="grid gap-2 py-5 md:grid-cols-3">
              <dt className="font-medium">{f.q}</dt>
              <dd className="text-sm text-muted md:col-span-2">{f.a}</dd>
            </div>
          ))}
        </dl>
      </section>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white p-3 lg:hidden">
        <a
          href="#find-parts"
          className="flex h-12 items-center justify-center rounded-full bg-copper text-sm font-semibold text-white"
        >
          Find my parts
        </a>
      </div>
    </main>
  );
}
