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
    blurb: "Cabin filters, brake pads, wipers, and 12 V batteries are common requests for BYD cars.",
    models: ["byd-atto-3", "byd-dolphin"],
    image: "/media/brake.jpg",
  },
  {
    name: "Tata",
    blurb: "Use the EV model page for a Nexon EV or Tiago EV. Petrol and diesel Tata cars use a different parts list.",
    models: ["tata-nexon-ev", "tata-tiago-ev"],
    image: "/media/filter.jpg",
  },
  {
    name: "MG",
    blurb: "MG ZS EV service parts are mostly brakes, the cabin filter, tyres, and wipers.",
    models: ["mg-zs-ev"],
    image: "/media/brake.jpg",
  },
  {
    name: "Dongfeng",
    blurb: "Send the model name from the Bluebook so we can check the pad, filter, or light you need.",
    models: [],
    image: "/media/hero-bay.jpg",
  },
  {
    name: "Chery / Omoda",
    blurb: "Send the model and a photo of the old part. Cabin filters and brake sizes vary by model.",
    models: [],
    image: "/media/filter.jpg",
  },
  {
    name: "Changan",
    blurb: "Write the model and year. We will check the part against that vehicle.",
    models: [],
    image: "/media/chain.jpg",
  },
  {
    name: "Electric scooters",
    blurb: "NIU, Yadea, and similar scooters need brakes, tyres, and lights. They do not use engine oil.",
    models: ["niu-electric-scooter", "yadea-electric-scooter"],
    image: "/media/brake.jpg",
  },
];

export const Route = createFileRoute("/ev-parts")({
  head: () => ({
    meta: [
      { title: "EV parts and accessories in Nepal — Nepal Auto World" },
      {
        name: "description",
        content:
          "EV parts and accessories for BYD, Tata, MG, Dongfeng, Chery/Omoda, Changan, and electric scooters. Ask for a quote if the part is not in the catalog yet.",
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
    <main>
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
      <section className="bg-navy text-white">
        <div className="mx-auto grid max-w-6xl items-center gap-8 px-4 py-12 lg:grid-cols-[1.1fr_0.9fr]">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-amber">Electric vehicles</p>
            <h1 className="mt-3 font-display text-5xl tracking-wide sm:text-6xl">EV parts and accessories</h1>
            <p className="mt-4 max-w-xl text-white/80">
              Battery cars and scooters still need cabin filters, wipers, tyres, brake pads, and 12 V
              batteries. If a part is not in the catalog yet, send the model and a photo.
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
              <Link to="/guides/$slug" params={{ slug: "ev-routine-parts" }} className="inline-flex h-12 items-center text-sm text-amber">
                EV maintenance guide
              </Link>
            </div>
          </div>
          <div className="overflow-hidden rounded-3xl border border-white/10 shadow-sm">
            <img
              src="/media/hero-bay.jpg"
              alt="Service bay with a motorcycle, a white SUV on a lift, and parts shelves"
              width={1280}
              height={720}
              className="aspect-video w-full object-cover"
            />
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-12">
        <h2 className="font-display text-4xl tracking-wide">Shop by brand</h2>
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {BRANDS.map((brand) => (
            <article key={brand.name} className="overflow-hidden rounded-2xl border border-line bg-surface shadow-sm">
              <div className="h-2 bg-copper" />
              <div className="grid gap-4 p-5 sm:grid-cols-[120px_1fr]">
                <img
                  src={brand.image}
                  alt=""
                  width={240}
                  height={180}
                  className="h-24 w-full rounded-xl object-cover sm:h-full"
                />
                <div>
                  <h3 className="font-display text-3xl tracking-wide">{brand.name}</h3>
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
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="border-t border-line bg-white">
        <div className="mx-auto max-w-6xl px-4 py-12">
          <h2 className="font-display text-4xl tracking-wide">EV model pages</h2>
          <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {evVehicles.map((vehicle) => (
              <li key={vehicle.slug}>
                <Link
                  to="/vehicles/$slug"
                  params={{ slug: vehicle.slug }}
                  className="flex items-center gap-3 overflow-hidden rounded-2xl border border-line bg-bg hover:border-copper"
                >
                  <img src={vehicle.image} alt="" width={160} height={120} className="h-20 w-24 object-cover" />
                  <span className="pr-4 font-display text-2xl tracking-wide">{vehicle.name}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </main>
  );
}
