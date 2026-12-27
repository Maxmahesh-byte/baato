import { createFileRoute, Link } from "@tanstack/react-router";
import { CatalogPager, paginate } from "@/components/catalog-pager";
import { JsonLd } from "@/components/json-ld";
import { PartCard } from "@/components/part-card";
import { SavedVehicleForm, useSavedVehicle } from "@/components/saved-vehicle";
import { categories, isQuoteOnly, vehicleName, vehicles } from "@/lib/catalog";
import { getStorefrontCatalog } from "@/lib/storefront.functions";
import { catalogHeading } from "@/lib/checkout";
import { withSellableStock } from "@/lib/inventory";
import { getPublicStock } from "@/lib/orders.functions";
import { matchingVehicles, partMatchesQuery, searchHint } from "@/lib/part-search";
import { partListsVehicle } from "@/lib/saved-vehicle";
import { breadcrumbNode } from "@/lib/seo";
import { indexablePartTypes } from "@/lib/part-types";
import { seoRobots } from "@/lib/request-host";
import { abs } from "@/lib/site";
import { useEffect } from "react";
import { trackDemand, trackOnce } from "@/lib/demand";

type PartSearch = { q?: string; vehicle?: string; cat?: string; page?: string };

export const Route = createFileRoute("/parts/")({
  validateSearch: (search: Record<string, unknown>): PartSearch => ({
    q: typeof search.q === "string" && search.q ? search.q : undefined,
    vehicle: typeof search.vehicle === "string" && search.vehicle ? search.vehicle : undefined,
    cat: typeof search.cat === "string" && search.cat ? search.cat : undefined,
    page: typeof search.page === "string" && search.page ? search.page : undefined,
  }),
  loader: async () => ({ stock: await getPublicStock(), parts: await getStorefrontCatalog() }),
  head: () => ({
    meta: [
      { title: "Vehicle parts catalog — Nepal Auto World" },
      {
        name: "description",
        content:
          "Search motorcycle, car, and EV parts by OEM number, official name, or a workshop term such as shocker or clutch plate.",
      },
      { name: "robots", content: seoRobots("index,follow") },
    ],
    links: [{ rel: "canonical", href: abs("/parts") }],
  }),
  component: Catalog,
});

function Catalog() {
  const { q, vehicle, cat, page } = Route.useSearch();
  const { stock, parts } = Route.useLoaderData();
  const { saved, ready, vehicle: savedVehicle } = useSavedVehicle();
  const query = (q ?? "").trim();
  const activeVehicle =
    vehicle === "all" ? undefined : (vehicle ?? (ready ? saved?.slug : undefined));
  const categoryName = cat ? categories.find((c) => c.slug === cat)?.name : undefined;
  const priced = parts.map((part) =>
    isQuoteOnly(part) ? part : withSellableStock(part, stock[part.slug]),
  );
  const list = priced.filter((p) => {
    if (activeVehicle && !p.vehicles.includes(activeVehicle)) return false;
    if (cat && p.category !== cat) return false;
    if (!query) return true;
    return partMatchesQuery(p, query);
  });
  const paged = paginate(list, Number(page) || 1);
  const hint = query ? searchHint(query) : null;
  const vehicleHits = query ? matchingVehicles(query) : [];

  useEffect(() => {
    if (!query) return;
    trackOnce(
      `search:${query}:${activeVehicle ?? "all"}:${cat ?? ""}`,
      "search",
      query,
      String(list.length),
      list.length,
    );
  }, [query, activeVehicle, cat, list.length]);

  const title = catalogHeading({
    query: q,
    vehicleName: activeVehicle ? vehicleName(activeVehicle) : undefined,
    categoryName,
  });

  return (
    <main className="mx-auto max-w-6xl px-4 py-10">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            breadcrumbNode([
              { name: "Home", path: "/" },
              { name: "Catalog", path: "/parts" },
            ]),
            {
              "@type": "ItemList",
              name: title,
              itemListElement: paged.slice.map((p, i) => ({
                "@type": "ListItem",
                position: i + 1,
                url: abs(`/parts/${p.slug}`),
                name: p.name,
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
        <span className="text-fg">Catalog</span>
      </nav>
      <p className="mt-6 text-xs uppercase tracking-[0.18em] text-copper">Catalog</p>
      <h1 className="mt-2 font-display text-5xl tracking-wide">{title}</h1>
      <p className="mt-3 max-w-2xl text-sm text-muted">
        {list.length} parts. Search by OEM number, part name, or a workshop word such as shocker,
        chimta bush, or clutch plate.
      </p>
      {hint ? (
        <p className="mt-2 text-sm text-navy">
          Showing results for {hint}.
        </p>
      ) : null}
      <div className="mt-6 grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_280px]">
        <div className="min-w-0">
          {ready && savedVehicle ? (
            <p className="mb-4 rounded-2xl border border-line bg-surface px-4 py-3 text-sm">
              Saved vehicle: <strong>{savedVehicle.name}</strong>
              {saved?.year ? ` (${saved.year})` : ""}. The catalog is filtered to parts listed for
              that model.{" "}
              <Link to="/parts" search={{ q, vehicle: "all", cat }} className="text-copper">
                Show all vehicles
              </Link>
            </p>
          ) : null}
          <div className="flex flex-nowrap gap-2 overflow-x-auto pb-1">
            <Link
              to="/parts"
              search={{ q, vehicle: "all", cat }}
              className={`shrink-0 whitespace-nowrap rounded-full border px-3 py-2 text-sm ${!activeVehicle ? "border-copper text-copper" : "border-line text-muted"}`}
            >
              All vehicles
            </Link>
            {vehicles.map((v) => (
              <Link
                key={v.slug}
                to="/parts"
                search={{ q, cat, vehicle: v.slug }}
                className={`shrink-0 whitespace-nowrap rounded-full border px-3 py-2 text-sm ${activeVehicle === v.slug ? "border-copper text-copper" : "border-line text-muted"}`}
                onClick={() => trackDemand("vehicle", v.slug)}
              >
                {v.name}
              </Link>
            ))}
          </div>
          <div className="mt-3 flex flex-nowrap gap-2 overflow-x-auto pb-1">
            <Link
              to="/parts"
              search={{ q, vehicle: activeVehicle, cat: undefined }}
              className={`shrink-0 whitespace-nowrap rounded-full border px-3 py-2 text-sm ${!cat ? "border-copper text-copper" : "border-line text-muted"}`}
            >
              All systems
            </Link>
            {categories.map((c) => (
              <Link
                key={c.slug}
                to="/parts"
                search={{ q, vehicle: activeVehicle, cat: c.slug }}
                className={`shrink-0 whitespace-nowrap rounded-full border px-3 py-2 text-sm ${cat === c.slug ? "border-copper text-copper" : "border-line text-muted"}`}
              >
                {c.name}
              </Link>
            ))}
          </div>
          {list.length === 0 ? (
            <div className="mt-10 rounded-2xl border border-line bg-surface p-5">
              <p className="text-muted">
                Nothing in the catalog matches yet. Try the model name, an OEM number, or a workshop
                word. If the part is not listed, send a photo quote.
              </p>
              {vehicleHits.length ? (
                <ul className="mt-4 flex flex-wrap gap-2">
                  {vehicleHits.map((item) => (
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
              ) : null}
              <Link to="/quote" className="mt-4 inline-block text-copper">
                Request a photo quote
              </Link>
            </div>
          ) : (
            <>
              <div className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-3">
                {paged.slice.map((p) => (
                  <div key={p.slug} className="min-w-0">
                    <PartCard part={p} />
                    {ready && saved?.slug && partListsVehicle(p, saved.slug) ? (
                      <p className="mt-2 text-xs text-muted">Listed for your saved vehicle. Confirm the year and size before you order.</p>
                    ) : null}
                  </div>
                ))}
              </div>
              <CatalogPager
                page={paged.page}
                pages={paged.pages}
                search={{ q, vehicle: activeVehicle ?? "all", cat }}
              />
            </>
          )}
        </div>
        <div className="lg:sticky lg:top-24">
          <SavedVehicleForm compact />
        </div>
      </div>
      <section className="mt-14">
        <h2 className="font-display text-3xl tracking-wide">Part prices in Nepal</h2>
        <ul className="mt-4 flex flex-wrap gap-2">
          {indexablePartTypes().map((t) => (
            <li key={t.slug}>
              <Link
                to="/parts/$slug"
                params={{ slug: t.slug }}
                className="inline-flex rounded-full border border-line px-3 py-2 text-sm hover:border-copper"
              >
                {t.name} price in Nepal
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
