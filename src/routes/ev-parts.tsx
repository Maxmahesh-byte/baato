import { createFileRoute, getRouteApi, Link } from "@tanstack/react-router";
import { JsonLd } from "@/components/json-ld";
import { vehicles } from "@/lib/catalog";
import { whatsappHref } from "@/lib/checkout";
import { breadcrumbNode } from "@/lib/seo";
import { seoRobots } from "@/lib/request-host";
import { abs } from "@/lib/site";
import { formatWhatsappDisplay } from "@/lib/whatsapp";

const rootRoute = getRouteApi("__root__");

const BRANDS = [
  {
    name: "BYD",
    blurb: "Atto 3 and Dolphin are the BYD cars most often asked about. Cabin filters, pads, wipers, and 12 V batteries are the usual requests.",
    models: ["byd-atto-3", "byd-dolphin"],
  },
  {
    name: "Tata",
    blurb: "Nexon EV and Tiago EV need EV-specific lists. Do not use the petrol Nexon or Tiago filter pages for these cars.",
    models: ["tata-nexon-ev", "tata-tiago-ev"],
  },
  {
    name: "MG",
    blurb: "MG ZS EV service is mostly brakes, cabin filter, tyres, and wipers. Facelift lights can differ.",
    models: ["mg-zs-ev"],
  },
  {
    name: "Dongfeng",
    blurb: "Dongfeng electric cars and vans are sold in Nepal in more than one body. Send the model name from the Bluebook before we quote a pad or filter.",
    models: [],
  },
  {
    name: "Chery / Omoda",
    blurb: "Chery and Omoda EVs use their own cabin filters and brake sizes. A photo of the old part is the safest start.",
    models: [],
  },
  {
    name: "Changan",
    blurb: "Changan electric models are not interchangeable with petrol Changan service kits. Write the model and year.",
    models: [],
  },
  {
    name: "Electric scooters",
    blurb: "NIU, Yadea, and similar hub-motor scooters need brakes, tyres, and lights. They do not use engine oil or a CVT belt.",
    models: ["niu-electric-scooter", "yadea-electric-scooter"],
  },
];

export const Route = createFileRoute("/ev-parts")({
  head: () => ({
    meta: [
      { title: "EV parts and accessories in Nepal — Nepal Auto World" },
      {
        name: "description",
        content:
          "EV parts and accessories for BYD, Tata, MG, Dongfeng, Chery/Omoda, Changan, and electric scooters. Ask for a quote when a listing is not in the catalog yet.",
      },
      { name: "robots", content: seoRobots("index,follow") },
    ],
    links: [{ rel: "canonical", href: abs("/ev-parts") }],
  }),
  component: EvPartsPage,
});

function EvPartsPage() {
  const { whatsappE164 } = rootRoute.useLoaderData();
  const evVehicles = vehicles.filter((vehicle) => vehicle.ev);
  return (
    <main className="mx-auto max-w-6xl px-4 py-10">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            breadcrumbNode([
              { name: "Home", path: "/" },
              { name: "EV parts", path: "/ev-parts" },
            ]),
            {
              "@type": "CollectionPage",
              name: "EV parts and accessories in Nepal",
              url: abs("/ev-parts"),
            },
          ],
        }}
      />
      <p className="text-xs uppercase tracking-[0.18em] text-copper">Electric vehicles</p>
      <h1 className="mt-2 font-display text-5xl tracking-wide">EV parts and accessories</h1>
      <p className="mt-4 max-w-3xl text-muted">
        Battery cars and scooters still wear cabin filters, wipers, tyres, brake pads, and 12 V
        batteries. High-voltage packs stay with the authorised dealer. If a listing is not in the
        catalog yet, send the model and a photo.
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link to="/quote" className="inline-flex h-12 items-center rounded-full bg-copper px-5 text-sm font-semibold text-white">
          Request a quote
        </Link>
        <a
          href={whatsappHref(
            whatsappE164,
            "Namaste Nepal Auto World, I need an EV part. Make, model, year:",
          )}
          className="inline-flex h-12 items-center rounded-full bg-[#128C7E] px-5 text-sm font-semibold text-white"
        >
          WhatsApp {formatWhatsappDisplay(whatsappE164)}
        </a>
        <Link to="/guides/$slug" params={{ slug: "ev-routine-parts" }} className="inline-flex h-12 items-center text-sm text-copper">
          EV maintenance guide
        </Link>
      </div>
      <section className="mt-12 grid gap-4 md:grid-cols-2">
        {BRANDS.map((brand) => (
          <article key={brand.name} className="rounded-2xl border border-line bg-surface p-5 shadow-sm">
            <h2 className="font-display text-3xl tracking-wide">{brand.name}</h2>
            <p className="mt-2 text-sm text-muted">{brand.blurb}</p>
            {brand.models.length ? (
              <ul className="mt-4 flex flex-wrap gap-2">
                {brand.models.map((slug) => {
                  const vehicle = vehicles.find((item) => item.slug === slug);
                  if (!vehicle) return null;
                  return (
                    <li key={slug}>
                      <Link
                        to="/vehicles/$slug"
                        params={{ slug }}
                        className="inline-flex rounded-full border border-line px-3 py-2 text-sm hover:border-copper"
                      >
                        {vehicle.name}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="mt-4 text-sm">
                <Link to="/quote" className="text-copper">
                  Send the model for a quote
                </Link>
              </p>
            )}
          </article>
        ))}
      </section>
      <section className="mt-12">
        <h2 className="font-display text-3xl tracking-wide">EV model pages</h2>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {evVehicles.map((vehicle) => (
            <li key={vehicle.slug}>
              <Link
                to="/vehicles/$slug"
                params={{ slug: vehicle.slug }}
                className="block rounded-2xl border border-line bg-surface px-4 py-4 hover:border-copper"
              >
                <span className="font-display text-2xl tracking-wide">{vehicle.name}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
