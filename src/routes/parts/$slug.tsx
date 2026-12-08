import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { JsonLd } from "@/components/json-ld";
import { PartCard } from "@/components/part-card";
import { vehicleName } from "@/lib/catalog";
import { listCatalogue } from "@/lib/catalogue";
import { useCart } from "@/lib/cart";
import { liveOffers, useMarket, vendorById } from "@/lib/market";
import { townBySlug, usePlace } from "@/lib/nepal";
import { telHref, waHref } from "@/lib/phone";
import { abs, SITE } from "@/lib/site";
import { npr } from "@/lib/utils";
import { useState } from "react";

export const Route = createFileRoute("/parts/$slug")({
  loader: async ({ params }) => {
    const all = await listCatalogue();
    const part = all.find((p) => p.slug === params.slug);
    if (!part) throw notFound();
    const related = all.filter((p) => p.slug !== part.slug && p.category === part.category).slice(0, 3);
    return { part, related };
  },
  head: ({ loaderData }) => {
    const part = loaderData?.part;
    if (!part) return { meta: [{ title: "Part not found — BAATO" }] };
    return {
      meta: [
        { title: `${part.name} — ${npr(part.price)} | BAATO` },
        { name: "description", content: part.lead },
        { name: "robots", content: "index,follow" },
      ],
      links: [{ rel: "canonical", href: abs(`/parts/${part.slug}`) }],
    };
  },
  notFoundComponent: () => (
    <main className="mx-auto max-w-6xl px-4 py-16">
      <h1 className="font-display text-4xl">Part not listed</h1>
      <Link to="/parts" search={{}} className="mt-4 inline-block text-copper">
        Back to catalog
      </Link>
    </main>
  ),
  component: Product,
});

function Product() {
  const { part, related } = Route.useLoaderData();
  const add = useCart((s) => s.add);
  const [added, setAdded] = useState(false);
  const offers = useMarket((s) => s.offers);
  const listed = liveOffers(offers, part.slug);
  const place = townBySlug(usePlace((s) => s.slug)) ?? townBySlug("kathmandu");

  return (
    <main className="mx-auto max-w-6xl px-4 py-10">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "BreadcrumbList",
              itemListElement: [
                { "@type": "ListItem", position: 1, name: "Home", item: abs("/") },
                { "@type": "ListItem", position: 2, name: "Catalog", item: abs("/parts") },
                { "@type": "ListItem", position: 3, name: part.name, item: abs(`/parts/${part.slug}`) },
              ],
            },
            {
              "@type": "Product",
              name: part.name,
              sku: part.sku,
              image: abs(part.image),
              description: part.body,
              brand: { "@type": "Brand", name: SITE.name },
              category: part.category,
              offers: {
                "@type": "Offer",
                url: abs(`/parts/${part.slug}`),
                priceCurrency: "NPR",
                price: part.price,
                availability: part.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
                seller: { "@type": "Organization", name: SITE.legal },
              },
            },
          ],
        }}
      />
      <nav className="text-sm text-muted">
        <Link to="/" className="hover:text-fg">
          Home
        </Link>
        <span className="px-2">/</span>
        <Link to="/parts" search={{}} className="hover:text-fg">
          Catalog
        </Link>
        <span className="px-2">/</span>
        <span className="text-fg">{part.name}</span>
      </nav>
      <div className="mt-6 grid gap-8 lg:grid-cols-2">
        <img
          src={part.image}
          alt={part.name}
          width={800}
          height={600}
          className="w-full rounded-2xl border border-line object-cover"
        />
        <div>
          <p className="text-xs uppercase tracking-[0.18em] text-copper">{part.quality}</p>
          <h1 className="mt-2 font-display text-5xl leading-none tracking-wide">{part.name}</h1>
          <p className="mt-3 text-muted">{part.lead}</p>
          <p className="mt-4 font-display text-4xl">{npr(part.price)}</p>
          <p className="mt-1 text-sm text-muted">
            SKU {part.sku} · {part.stock} in the Valley cage · {place ? `${place.eta} to ${place.name}` : part.eta}
          </p>
          <button
            type="button"
            className="mt-6 h-12 rounded-full bg-copper px-8 text-sm font-medium text-bg"
            onClick={() => {
              add(part.slug, 1);
              setAdded(true);
            }}
          >
            {added ? "Added — add another" : "Add to dispatch list"}
          </button>
          <h2 className="mt-8 font-display text-2xl tracking-wide">Who has it</h2>
          {listed.length === 0 ? (
            <p className="mt-2 text-sm text-muted">No vendor has this checked in. The BAATO desk price above is the fallback.</p>
          ) : (
            <ul className="mt-3 divide-y divide-line border-y border-line">
              {listed.map((o) => {
                const vendor = vendorById(o.vendorId);
                if (!vendor) return null;
                const text = `BAATO: I want ${part.name} (${part.sku}) at ${npr(o.price)} from ${vendor.name}.`;
                return (
                  <li key={o.vendorId} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="font-medium">{vendor.name}</p>
                      <p className="text-sm text-muted">
                        {vendor.area}, {vendor.city} · {npr(o.price)}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        className="h-11 rounded-full bg-copper px-4 text-sm font-medium text-bg"
                        onClick={() => add(part.slug, 1, vendor.id)}
                      >
                        Buy
                      </button>
                      <a
                        href={waHref(vendor.phone, text)}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex h-11 items-center rounded-full border border-line px-4 text-sm"
                      >
                        WhatsApp
                      </a>
                      <a href={telHref(vendor.phone)} className="inline-flex h-11 items-center rounded-full border border-line px-4 text-sm">
                        Call
                      </a>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
          <h2 className="mt-8 font-display text-2xl tracking-wide">Fits</h2>
          <ul className="mt-2 flex flex-wrap gap-2">
            {part.vehicles.map((v) => (
              <li key={v}>
                <Link
                  to="/vehicles/$slug"
                  params={{ slug: v }}
                  className="inline-flex rounded-full border border-line px-3 py-2 text-sm hover:border-copper"
                >
                  {vehicleName(v)}
                </Link>
              </li>
            ))}
          </ul>
          <h2 className="mt-8 font-display text-2xl tracking-wide">Spec</h2>
          <dl className="mt-2 divide-y divide-line border-y border-line">
            {part.specs.map((s) => (
              <div key={s.label} className="flex justify-between gap-4 py-2 text-sm">
                <dt className="text-muted">{s.label}</dt>
                <dd>{s.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
      <article className="mt-10 max-w-3xl">
        <h2 className="font-display text-3xl tracking-wide">Why this SKU exists</h2>
        <p className="mt-3 text-base leading-relaxed text-muted">{part.body}</p>
      </article>
      {related.length > 0 && (
        <section className="mt-14">
          <h2 className="font-display text-3xl tracking-wide">Same system</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            {related.map((p) => (
              <PartCard key={p.slug} part={p} />
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
