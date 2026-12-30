import { createFileRoute, getRouteApi, Link, notFound } from "@tanstack/react-router";
import { JsonLd } from "@/components/json-ld";
import { PartCard } from "@/components/part-card";
import { isQuoteOnly, vehicleName } from "@/lib/catalog";
import { getStorefrontPart, getStorefrontRelated, getStorefrontTypePage } from "@/lib/storefront.functions";
import { whatsappHref } from "@/lib/checkout";
import { productWhatsappMessage, quotePriceMailto, quotePriceWhatsappMessage } from "@/lib/whatsapp";
import { useCart } from "@/lib/cart";
import { getShopConfig } from "@/lib/orders.functions";
import { categoryBySlug } from "@/lib/catalog";
import { enrichPart } from "@/lib/part-content";
import { partShareMeta, productPageJsonLd } from "@/lib/seo";
import { PartTypePage } from "@/components/part-type-page";
import { partTypeBySlug } from "@/lib/part-types";
import { seoRobots } from "@/lib/request-host";
import { abs } from "@/lib/site";
import { npr } from "@/lib/utils";
import { useEffect, useState } from "react";
import { trackDemand, trackOnce } from "@/lib/demand";

export const Route = createFileRoute("/parts/$slug")({
  validateSearch: (search: Record<string, unknown>): { page?: number } => {
    const raw = typeof search.page === "number" ? search.page : Number(String(search.page ?? "").replace(/^"+|"+$/g, ""));
    return { page: Number.isInteger(raw) && raw > 1 ? raw : undefined };
  },
  loaderDeps: ({ search }) => ({ page: search.page }),
  loader: async ({ params, deps }) => {
    const type = partTypeBySlug(params.slug);
    if (type) {
      const [config, listing] = await Promise.all([
        getShopConfig(),
        getStorefrontTypePage({ data: { slug: type.slug, page: deps.page ? String(deps.page) : undefined } }),
      ]);
      if (!listing) throw notFound();
      return { view: "type" as const, typeSlug: type.slug, listing, config, part: undefined };
    }
    const found = await getStorefrontPart({ data: params.slug });
    if (!found) throw notFound();
    const [config, related] = await Promise.all([
      getShopConfig(),
      getStorefrontRelated({ data: found.slug }),
    ]);
    return {
      view: "part" as const,
      part: found,
      config,
      items: related.items,
      siblings: related.siblings,
    };
  },
  head: ({ loaderData }) => {
    if (loaderData?.view === "type") {
      const type = partTypeBySlug(loaderData.typeSlug);
      if (!type) return { meta: [{ title: "Nepal Auto World" }] };
      const prices = loaderData.listing.priced;
      const range = prices.length
        ? { low: Math.min(...prices), high: Math.max(...prices) }
        : null;
      const priceText = range
        ? range.low === range.high
          ? ` — ${npr(range.low)}`
          : ` — ${npr(range.low)} to ${npr(range.high)}`
        : "";
      return {
        meta: [
          { title: `${type.name} price in Nepal${priceText} | Nepal Auto World` },
          { name: "description", content: type.intro },
          // Guide-only pages (no SKUs yet) stay out of the index until stock exists.
          { name: "robots", content: seoRobots(loaderData.listing.total ? "index,follow" : "noindex,follow") },
        ],
        links: [{ rel: "canonical", href: abs((loaderData.listing.page ?? 1) > 1 ? `/parts/${type.slug}?page=${loaderData.listing.page}` : `/parts/${type.slug}`) }],
      };
    }
    const part = loaderData?.part;
    if (!part) return { meta: [{ title: "Part not found — Nepal Auto World" }] };
    return {
      meta: [...partShareMeta(part), { name: "robots", content: seoRobots("index,follow") }],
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
  component: PartsSlugPage,
});

function PartsSlugPage() {
  const data = Route.useLoaderData();
  if (data.view === "type") {
    return (
      <PartTypePage
        typeSlug={data.typeSlug}
        listing={data.listing}
        whatsappE164={data.config.whatsappE164}
      />
    );
  }
  return <Product />;
}

const rootRoute = getRouteApi("__root__");

function Product() {
  const data = Route.useLoaderData();
  const { config } = data;
  const { contactEmail } = rootRoute.useLoaderData();
  const part = data.part!;
  const quoteOnly = isQuoteOnly(part);
  const vehicleLabel = part.vehicles.map((id) => vehicleName(id)).join(", ");
  const add = useCart((s) => s.add);
  const inCart = useCart((s) => s.lines.find((line) => line.slug === part.slug)?.qty ?? 0);
  const [added, setAdded] = useState(false);
  const related = data.items ?? [];
  const siblings = data.siblings ?? [];
  const content = enrichPart(part);
  const category = categoryBySlug(part.category);

  useEffect(() => {
    trackOnce(`view:${part.slug}`, "part_view", part.slug);
  }, [part.slug]);

  return (
    <main className="mx-auto max-w-6xl px-4 py-10">
      <JsonLd data={productPageJsonLd(part)} />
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
          src={content.image}
          alt={part.name}
          width={800}
          height={600}
          className="w-full rounded-2xl border border-line bg-[#F4F6F8] object-contain p-6"
        />
        <div>
          <p className="text-xs uppercase tracking-[0.18em] text-copper">{part.quality}</p>
          <h1 className="mt-2 font-display text-5xl leading-none tracking-wide">{part.name}</h1>
          <p className="mt-3 text-muted">{content.description}</p>
          {quoteOnly ? (
            <p className="mt-4 font-display text-4xl">Price on request</p>
          ) : (
            <p className="mt-4 font-display text-4xl">{npr(part.price)}</p>
          )}
          <p className="mt-1 text-sm text-muted">
            Part number {part.sku}
            {quoteOnly ? " · Price is available on request" : ` · ${part.stock} in stock`}
          </p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            {quoteOnly ? null : (
              <button
                type="button"
                disabled={part.stock <= 0 || inCart >= part.stock}
                className="h-12 rounded-full bg-copper px-8 text-sm font-medium text-white disabled:opacity-60"
                onClick={() => {
                  add(part.slug, 1, part.stock);
                  trackDemand("cart_add", part.slug);
                  setAdded(true);
                }}
              >
                {part.stock <= 0
                  ? "Out of stock"
                  : inCart >= part.stock
                    ? "Cage limit reached"
                    : added
                      ? "Added — add another"
                      : "Add to dispatch list"}
              </button>
            )}
            {config.whatsappE164 ? (
              <a
                href={whatsappHref(
                  config.whatsappE164,
                  quoteOnly
                    ? quotePriceWhatsappMessage(part.name, part.sku, vehicleLabel)
                    : productWhatsappMessage(part.name, part.sku, vehicleLabel),
                )}
                className="inline-flex h-12 items-center justify-center rounded-full border border-line px-5 text-sm"
                onClick={() => trackDemand("wa_click", part.slug, "whatsapp")}
              >
                {quoteOnly ? "Ask for price on WhatsApp" : "Ask on WhatsApp"}
              </a>
            ) : null}
            {quoteOnly ? (
              <Link
                to="/quote"
                search={{ part: part.name, vehicle: part.vehicles[0] ?? "", sku: part.sku } as never}
                className="inline-flex h-12 items-center justify-center rounded-full border border-line px-5 text-sm"
              >
                Request a price
              </Link>
            ) : null}
            {quoteOnly && contactEmail ? (
              <a
                href={quotePriceMailto(contactEmail, part.name, part.sku, vehicleLabel)}
                className="inline-flex h-12 items-center justify-center rounded-full border border-line px-5 text-sm"
                onClick={() => trackDemand("email_click", part.slug, "email")}
              >
                Email {contactEmail}
              </a>
            ) : null}
          </div>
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
        <h2 className="font-display text-3xl tracking-wide">About this listing</h2>
        {content.sections.map((section) => (
          <section key={section.heading} className="mt-6">
            <h3 className="font-display text-2xl tracking-wide">{section.heading}</h3>
            <p className="mt-2 text-base leading-relaxed text-muted">{section.body}</p>
          </section>
        ))}
        {content.shopNote ? (
          <section className="mt-6">
            <h3 className="font-display text-2xl tracking-wide">Listing note</h3>
            <p className="mt-2 text-base leading-relaxed text-muted">{content.shopNote}</p>
          </section>
        ) : null}
        {content.localTerms.length ? (
          <p className="mt-6 text-sm text-muted">
            Workshop names: {content.localTerms.join(" · ")}
          </p>
        ) : null}
      </article>
      <section className="mt-10 max-w-3xl">
        <h2 className="font-display text-3xl tracking-wide">Questions</h2>
        <div className="mt-4 space-y-3">
          {content.faqs.map((faq) => (
            <details key={faq.q} className="rounded-2xl border border-line bg-surface p-4">
              <summary className="cursor-pointer font-medium">{faq.q}</summary>
              <p className="mt-2 text-sm leading-relaxed text-muted">{faq.a}</p>
            </details>
          ))}
        </div>
      </section>
      <section className="mt-10">
        <h2 className="font-display text-3xl tracking-wide">Related pages</h2>
        <ul className="mt-4 flex flex-wrap gap-2">
          {part.vehicles.map((slug) => (
            <li key={slug}>
              <Link
                to="/vehicles/$slug"
                params={{ slug }}
                className="inline-flex rounded-full border border-line px-3 py-2 text-sm hover:border-copper"
              >
                {vehicleName(slug)} parts
              </Link>
            </li>
          ))}
          {category ? (
            <li>
              <Link
                to="/category/$slug"
                params={{ slug: category.slug }}
                className="inline-flex rounded-full border border-line px-3 py-2 text-sm hover:border-copper"
              >
                {category.name}
              </Link>
            </li>
          ) : null}
          <li>
            <Link
              to="/guides/$slug"
              params={{ slug: content.guideSlug }}
              className="inline-flex rounded-full border border-line px-3 py-2 text-sm hover:border-copper"
            >
              Related guide
            </Link>
          </li>
          <li>
            <Link to="/parts" search={{ q: content.searchName }} className="inline-flex rounded-full border border-line px-3 py-2 text-sm hover:border-copper">
              Search {content.searchName}
            </Link>
          </li>
        </ul>
      </section>
      {siblings.length > 0 && (
        <section className="mt-14">
          <h2 className="font-display text-3xl tracking-wide">Other parts for this vehicle</h2>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {siblings.map((p) => (
              <PartCard key={p.slug} part={p} />
            ))}
          </div>
        </section>
      )}
      {related.length > 0 && (
        <section className="mt-14">
          <h2 className="font-display text-3xl tracking-wide">Same system</h2>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {related.map((p) => (
              <PartCard key={p.slug} part={p} />
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
