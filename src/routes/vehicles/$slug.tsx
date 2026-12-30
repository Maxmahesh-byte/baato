import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ListingPager } from "@/components/listing-pager";
import { JsonLd } from "@/components/json-ld";
import { PartCard } from "@/components/part-card";
import { kindPlural, vehicleBySlug, vehicles } from "@/lib/catalog";
import { getStorefrontVehiclePage } from "@/lib/storefront.functions";
import { breadcrumbNode } from "@/lib/seo";
import { seoRobots } from "@/lib/request-host";
import { abs } from "@/lib/site";

export const Route = createFileRoute("/vehicles/$slug")({
  validateSearch: (search: Record<string, unknown>): { page?: number } => {
    const raw = typeof search.page === "number" ? search.page : Number(String(search.page ?? "").replace(/^"+|"+$/g, ""));
    return { page: Number.isInteger(raw) && raw > 1 ? raw : undefined };
  },
  loaderDeps: ({ search }) => ({ page: search.page }),
  loader: async ({ params, deps }) => {
    const vehicle = vehicleBySlug(params.slug);
    if (!vehicle) throw notFound();
    const listing = await getStorefrontVehiclePage({ data: { vehicle: params.slug, page: deps.page ? String(deps.page) : undefined } });
    const related = vehicles
      .filter((item) => item.kind === vehicle.kind && item.slug !== vehicle.slug)
      .slice(0, 6);
    return { vehicle, listing, related };
  },
  head: ({ loaderData }) => {
    const v = loaderData?.vehicle;
    if (!v) return { meta: [{ title: "Vehicle — Nepal Auto World" }] };
    return {
      meta: [
        { title: `${v.name} spare parts in Nepal — Nepal Auto World` },
        { name: "description", content: v.intro },
        { name: "robots", content: seoRobots("index,follow") },
      ],
      links: [{ rel: "canonical", href: abs((loaderData?.listing?.page ?? 1) > 1 ? `/vehicles/${v.slug}?page=${loaderData?.listing?.page}` : `/vehicles/${v.slug}`) }],
    };
  },
  notFoundComponent: () => (
    <main className="mx-auto max-w-6xl px-4 py-16">
      <h1 className="font-display text-4xl">Vehicle not listed yet</h1>
      <p className="mt-3 text-muted">
        Parts are listed by model. If a model is not listed yet, ask before you order.
      </p>
    </main>
  ),
  component: VehiclePage,
});

function VehiclePage() {
  const { vehicle, listing, related } = Route.useLoaderData();
  const items = listing.parts;
  return (
    <main className="mx-auto max-w-6xl px-4 py-10">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            breadcrumbNode([
              { name: "Home", path: "/" },
              { name: "Catalog", path: "/parts" },
              { name: vehicle.name, path: `/vehicles/${vehicle.slug}` },
            ]),
            {
              "@type": "CollectionPage",
              name: `${vehicle.name} parts in Nepal`,
              description: vehicle.intro,
              url: abs(`/vehicles/${vehicle.slug}`),
            },
            {
              "@type": "ItemList",
              name: `${vehicle.name} parts`,
              itemListElement: listing.links.map((part, index) => ({
                "@type": "ListItem",
                position: index + 1,
                name: part.name,
                url: abs(`/parts/${part.slug}`),
              })),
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
        <span className="text-fg">{vehicle.name}</span>
      </nav>
      <p className="mt-6 text-xs uppercase tracking-[0.18em] text-copper">
        {vehicle.ev ? `Electric ${vehicle.kind.toLowerCase()}` : vehicle.kind}
      </p>
      <h1 className="mt-2 font-display text-5xl tracking-wide">{vehicle.name} parts</h1>
      <p className="mt-4 max-w-3xl leading-relaxed text-muted">{vehicle.intro}</p>
      <h2 className="mt-8 font-display text-2xl tracking-wide">What to check</h2>
      <ul className="mt-3 max-w-3xl list-disc space-y-2 pl-5 text-sm text-muted">
        {vehicle.notes.map((n) => (
          <li key={n}>{n}</li>
        ))}
      </ul>
      <h2 className="mt-8 font-display text-3xl tracking-wide">Parts for this model</h2>
      {listing.total === 0 ? (
        <p className="mt-3 text-muted">
          No parts for this model are listed yet. Use the notes above, or{" "}
          <Link to="/quote" className="text-copper">
            send a photo quote
          </Link>{" "}
          with the year and a picture of the old part.
        </p>
      ) : (
        <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
          {items.map((p) => (
            <PartCard key={p.slug} part={p} />
          ))}
        </div>
      )}
      <ListingPager page={listing.page} pages={listing.pages} to="/vehicles/$slug" params={{ slug: vehicle.slug }} />
      {listing.types.length ? (
        <p className="mt-6 text-sm text-muted">
          Compare prices:{" "}
          {listing.types.map((t, i) => (
            <span key={t.slug}>
              <Link to="/parts/$slug" params={{ slug: t.slug }} className="text-copper">
                {t.name.toLowerCase()} price in Nepal
              </Link>
              {i < listing.types.length - 1 ? " · " : ""}
            </span>
          ))}
        </p>
      ) : null}
      <p className="mt-8 flex flex-wrap gap-4 text-sm">
        <Link to="/parts" search={{ vehicle: vehicle.slug }} className="text-copper">
          Filter the whole catalog to {vehicle.name}
        </Link>
        <Link to="/guides" className="text-copper">
          Maintenance guides
        </Link>
        {vehicle.ev ? (
          <Link to="/ev-parts" className="text-copper">
            EV parts hub
          </Link>
        ) : null}
      </p>
      {related.length > 0 ? (
        <section className="mt-12">
          <h2 className="font-display text-3xl tracking-wide">
            Other {kindPlural(vehicle.kind)}
          </h2>
          <ul className="mt-4 flex flex-wrap gap-2">
            {related.map((item) => (
              <li key={item.slug}>
                <Link
                  to="/vehicles/$slug"
                  params={{ slug: item.slug }}
                  className="inline-flex rounded-full border border-line px-3 py-2 text-sm hover:border-copper"
                >
                  {item.name}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </main>
  );
}
