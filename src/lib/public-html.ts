import { categories, categoryBySlug, isQuoteOnly, vehicleBySlug, vehicleName, vehicles, type Part } from "./catalog.ts";
import { catalogHeading, whatsappHref } from "./checkout.ts";
import { catalogPage, parseCatalogSearch } from "./catalog-query.ts";
import { enrichPart } from "./part-content.ts";
import { listingImage } from "./part-image.ts";
import { partTypeBySlug, priceRange } from "./part-types.ts";
import { partTypeJsonLd } from "./seo.ts";
import { guides, guideBySlug } from "./guides.ts";
import { towns, townBySlug } from "./nepal.ts";
import {
  breadcrumbNode,
  homeJsonLd,
  jsonLdScript,
  productPageJsonLd,
} from "./seo.ts";
import { abs, contactEmail, SITE } from "./site.ts";
import { isWorkersDevHost } from "./cloudflare-http.ts";
import { getPublicShopConfig } from "./shop.server.ts";
import { formatWhatsappDisplay, generalWhatsappMessage, productWhatsappMessage, quotePriceWhatsappMessage } from "./whatsapp.ts";
import { npr } from "./utils.ts";
import type { GarageSummary } from "./garages.ts";

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function robotsFor(host: string, content: string): string {
  return isWorkersDevHost(host) ? "noindex,nofollow" : content;
}

function pageUrl(path: string, page: number, extra?: Record<string, string | undefined>): string {
  const params = new URLSearchParams();
  if (extra) {
    for (const [key, value] of Object.entries(extra)) {
      if (value) params.set(key, value);
    }
  }
  if (page > 1) params.set("page", String(page));
  const query = params.toString();
  return query ? `${path}?${query}` : path;
}

function canonicalFor(path: string, page: number, extra?: Record<string, string | undefined>): string {
  return abs(pageUrl(path, page, extra));
}

function layout(opts: {
  host: string;
  title: string;
  description: string;
  canonical: string;
  robots: string;
  jsonLd?: unknown;
  body: string;
  resultCount?: number;
  partSlug?: string;
}): string {
  const shop = getPublicShopConfig();
  const email = contactEmail();
  const wa = shop.whatsappE164;
  const robots = robotsFor(opts.host, opts.robots);
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(opts.title)}</title>
<meta name="description" content="${escapeHtml(opts.description)}">
<meta name="robots" content="${escapeHtml(robots)}">
<meta name="theme-color" content="#0B1F3A">
<meta name="geo.region" content="NP-BA">
<meta name="geo.placename" content="Kathmandu">
<link rel="canonical" href="${escapeHtml(opts.canonical)}">
<link rel="icon" type="image/svg+xml" href="/favicon.svg">
<link rel="stylesheet" href="/store.css">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@500;600&family=Barlow:wght@400;500;600&display=swap">
<meta property="og:title" content="${escapeHtml(opts.title)}">
<meta property="og:description" content="${escapeHtml(opts.description)}">
<meta property="og:url" content="${escapeHtml(opts.canonical)}">
${opts.jsonLd ? `<script type="application/ld+json">${jsonLdScript(opts.jsonLd)}</script>` : ""}
</head>
<body${opts.resultCount != null ? ` data-result-count="${opts.resultCount}"` : ""}${opts.partSlug ? ` data-part-slug="${escapeHtml(opts.partSlug)}"` : ""}>
<header class="sticky top-0 z-40 bg-navy text-white shadow-sm">
<div class="mx-auto flex min-h-16 max-w-6xl flex-wrap items-center gap-x-3 gap-y-2 px-4 py-2">
<a href="/" class="font-display text-lg tracking-wide text-white">${escapeHtml(SITE.name)}</a>
<nav class="ml-2 hidden flex-wrap gap-x-3 text-[13px] text-white/75 lg:flex">
<a href="/parts">Catalog</a><a href="/ev-parts">EV parts</a><a href="/guides">Guides</a><a href="/quote">Quote</a><a href="/garages">Garages</a><a href="/nepal">Nepal</a><a href="/about">About</a><a href="/contact">Contact</a><a href="/faq">FAQ</a>
</nav>
<form action="/parts" method="get" class="ml-auto hidden min-w-0 flex-1 lg:block">
<label class="sr-only" for="q">Search parts</label>
<input id="q" name="q" placeholder="Part, OEM no., shocker" class="h-10 w-full rounded-full border border-white/10 bg-white px-4 text-sm text-navy">
</form>
<a href="/cart" class="ml-auto inline-flex h-11 items-center rounded-full bg-copper px-3 text-sm text-white">Cart <span data-cart-count>0</span></a>
<button type="button" data-menu-button class="inline-flex size-11 items-center justify-center rounded-full border border-white/20 lg:hidden" aria-expanded="false" aria-label="Open menu">Menu</button>
</div>
<div data-menu-panel hidden class="border-t border-white/10 bg-navy px-4 py-4 lg:hidden">
<form action="/parts" method="get" class="mb-4"><input name="q" placeholder="Search parts" class="h-11 w-full rounded-full bg-white px-4 text-sm text-navy"></form>
<div class="grid gap-2"><a href="/parts">Full catalog</a><a href="/quote">Photo quote</a><a href="/about">About</a><a href="/contact">Contact</a></div>
</div>
</header>
${opts.body}
<footer class="mt-20 bg-navy text-white">
<div class="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:grid-cols-3">
<div><p class="font-display text-xl">${escapeHtml(SITE.name)}</p><p class="mt-3 text-sm text-white/70">${escapeHtml(SITE.tagline)}</p></div>
<div class="text-sm"><p>${escapeHtml(SITE.operator)}</p><p>${escapeHtml(SITE.address)}</p>${email ? `<p>${escapeHtml(email)}</p>` : ""}<p><a href="${escapeHtml(whatsappHref(wa, generalWhatsappMessage()))}">WhatsApp ${escapeHtml(formatWhatsappDisplay(wa))}</a></p></div>
<div class="flex flex-col gap-2 text-sm"><a href="/parts">All parts</a><a href="/vehicles">Vehicles</a><a href="/guides">Guides</a><a href="/privacy">Privacy</a><a href="/orders/lookup">Find an order</a></div>
</div>
</footer>
<a href="${escapeHtml(whatsappHref(wa, generalWhatsappMessage()))}" data-demand="wa_click" data-dim="general" data-extra="whatsapp" class="fixed bottom-6 right-4 z-40 inline-flex h-14 items-center rounded-full bg-[#128C7E] px-4 text-sm font-semibold text-white">WhatsApp</a>
<script src="/store-boot.js" defer></script>
</body>
</html>`;
}

function card(part: Part): string {
  const quote = isQuoteOnly(part);
  return `<article class="flex h-full flex-col overflow-hidden rounded-xl border border-line bg-surface shadow-sm">
<a href="/parts/${escapeHtml(part.slug)}" class="block bg-[#F4F6F8]"><img src="${escapeHtml(listingImage(part))}" alt="${escapeHtml(part.name)}" width="320" height="240" class="h-28 w-full object-contain p-2 sm:h-36"></a>
<div class="flex flex-1 flex-col gap-1.5 p-3">
<p class="text-[10px] uppercase tracking-[0.14em] text-copper">${escapeHtml(part.quality)}</p>
<h3 class="font-display text-lg leading-tight"><a href="/parts/${escapeHtml(part.slug)}">${escapeHtml(part.name)}</a></h3>
<p class="text-xs text-muted">${escapeHtml(part.lead)}</p>
<p class="text-xs text-muted">${escapeHtml(part.vehicles.map(vehicleName).join(" · "))}</p>
<p class="mt-auto pt-2 text-sm">${quote ? "Price on request" : escapeHtml(npr(part.price))}</p>
</div></article>`;
}

function pager(path: string, page: number, pages: number, extra?: Record<string, string | undefined>): string {
  if (pages <= 1) return "";
  const links = [];
  if (page > 1) links.push(`<a href="${escapeHtml(pageUrl(path, page - 1, extra))}">Previous</a>`);
  for (let n = 1; n <= pages; n += 1) {
    links.push(`<a href="${escapeHtml(pageUrl(path, n, extra))}"${n === page ? ' aria-current="page"' : ""}>${n}</a>`);
  }
  if (page < pages) links.push(`<a href="${escapeHtml(pageUrl(path, page + 1, extra))}">Next</a>`);
  return `<nav aria-label="Catalog pages" class="mt-8 flex flex-wrap gap-2 text-sm">${links.join("")}<p>Page ${page} of ${pages}</p></nav>`;
}

function vehicleForm(): string {
  return `<form data-vehicle-form class="grid gap-3 rounded-2xl border border-line bg-surface p-4">
<label class="grid gap-1 text-sm">Vehicle<select class="h-11 rounded-xl border border-line px-3">${vehicles
    .map((vehicle) => `<option value="${escapeHtml(vehicle.slug)}">${escapeHtml(vehicle.name)}</option>`)
    .join("")}</select></label>
<label class="grid gap-1 text-sm">Year (optional)<input name="year" class="h-11 rounded-xl border border-line px-3" placeholder="2018"></label>
<button class="h-11 rounded-full bg-navy px-4 text-sm text-white">Save vehicle</button>
</form>`;
}

export function renderHomeHtml(host: string, featured: Part[], garages: GarageSummary[]): string {
  const faqs = [
    { q: "When will the part arrive?", a: "We confirm the delivery time by phone when you order." },
    { q: "How do I know the part fits?", a: "Each part page names the model and the size that matters. If you are not sure, ask before you order." },
    { q: "Are these genuine parts?", a: "We sell quality aftermarket parts in the correct size for the model. They are not sold as genuine manufacturer parts." },
  ];
  const body = `<main>
<section class="bg-navy text-white"><div class="mx-auto max-w-6xl px-4 py-10">
<p class="text-xs uppercase tracking-[0.16em] text-amber">Kathmandu parts shop</p>
<h1 class="mt-4 max-w-xl font-display text-5xl">Parts for bikes, scooters, cars and EVs in Nepal</h1>
<p class="mt-4 max-w-lg text-white/80">Choose your vehicle and see the parts listed for it. Some listings show a price. Others are price on request.</p>
<form action="/parts" method="get" class="mt-6 rounded-2xl bg-white p-4 text-navy">
<label class="text-sm" for="vehicle">Choose your vehicle</label>
<select id="vehicle" name="vehicle" class="mt-2 h-12 w-full rounded-full border border-line px-4">${vehicles
    .map((vehicle) => `<option value="${escapeHtml(vehicle.slug)}">${escapeHtml(vehicle.name)}</option>`)
    .join("")}</select>
<button class="mt-3 h-12 rounded-full bg-copper px-6 text-sm font-semibold text-white">Find parts</button>
</form>
</div></section>
<section class="mx-auto max-w-6xl px-4 py-10"><h2 class="font-display text-4xl">Shop by part</h2>
<ul class="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">${categories
    .map((category) => `<li><a class="block rounded-2xl border border-line bg-surface p-4" href="/category/${escapeHtml(category.slug)}">${escapeHtml(category.name)}</a></li>`)
    .join("")}</ul></section>
<section class="mx-auto max-w-6xl px-4 py-10"><h2 class="font-display text-4xl">Popular parts</h2>
<div class="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">${featured.map(card).join("")}</div>
<p class="mt-4"><a href="/parts">All parts</a></p></section>
<section class="mx-auto max-w-6xl px-4 py-10">${vehicleForm()}</section>
<section class="mx-auto max-w-6xl px-4 py-10"><h2 class="font-display text-3xl">Workshops</h2>
<ul class="mt-4 grid gap-3">${garages
    .map((garage) => `<li><a href="/garages/${escapeHtml(garage.slug)}">${escapeHtml(garage.name)} · ${escapeHtml(garage.town)}</a></li>`)
    .join("")}</ul></section>
</main>`;
  return layout({
    host,
    title: "Nepal Auto World — motorcycle and car parts",
    description:
      "Find motorcycle, car, and EV parts by vehicle. Cash on delivery across Nepal. Ask on WhatsApp or send a photo quote if the listing is not in the catalog yet.",
    canonical: abs("/"),
    robots: "index,follow",
    jsonLd: homeJsonLd(faqs, contactEmail()),
    body,
  });
}

export function renderCatalogHtml(host: string, parts: Part[], search: URLSearchParams): string {
  const parsed = parseCatalogSearch({
    q: search.get("q") ?? undefined,
    vehicle: search.get("vehicle") ?? undefined,
    cat: search.get("cat") ?? undefined,
    page: search.get("page") ?? undefined,
  });
  const catalog = catalogPage(parts, parsed);
  const title = catalogHeading({
    query: parsed.q,
    vehicleName: parsed.vehicle && parsed.vehicle !== "all" ? vehicleName(parsed.vehicle) : undefined,
    categoryName: parsed.cat ? categoryBySlug(parsed.cat)?.name : undefined,
  });
  const extra = { q: parsed.q, vehicle: parsed.vehicle, cat: parsed.cat };
  const body = `<main class="mx-auto max-w-6xl px-4 py-10">
<nav class="text-sm text-muted"><a href="/">Home</a> / Catalog</nav>
<h1 class="mt-2 font-display text-5xl">${escapeHtml(title)}</h1>
<p class="mt-3 text-sm text-muted">${catalog.total} parts. Search by OEM number, part name, or a workshop word such as shocker, chimta bush, or clutch plate.</p>
${catalog.hint ? `<p class="mt-2 text-sm">Showing results for ${escapeHtml(catalog.hint)}.</p>` : ""}
<div class="mt-4 flex flex-wrap gap-2">${vehicles
    .map((vehicle) => `<a class="rounded-full border border-line px-3 py-2 text-sm" href="${escapeHtml(pageUrl("/parts", 1, { ...extra, vehicle: vehicle.slug }))}">${escapeHtml(vehicle.name)}</a>`)
    .join("")}</div>
<div class="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">${catalog.parts.map(card).join("")}</div>
${catalog.total === 0 ? `<p class="mt-8">Nothing in the catalog matches yet. <a href="/quote">Request a photo quote</a>.</p>` : ""}
${pager("/parts", catalog.page, catalog.pages, extra)}
${vehicleForm()}
</main>`;
  return layout({
    host,
    title: "Vehicle parts catalog — Nepal Auto World",
    description:
      "Search motorcycle, car, and EV parts by OEM number, official name, or a workshop term such as shocker or clutch plate.",
    canonical: canonicalFor("/parts", catalog.page, catalog.page > 1 ? extra : undefined),
    robots: "index,follow",
    jsonLd: {
      "@context": "https://schema.org",
      "@graph": [
        breadcrumbNode([
          { name: "Home", path: "/" },
          { name: "Catalog", path: "/parts" },
        ]),
        {
          "@type": "ItemList",
          name: title,
          itemListElement: catalog.parts.map((part, index) => ({
            "@type": "ListItem",
            position: index + 1,
            url: abs(`/parts/${part.slug}`),
            name: part.name,
          })),
        },
      ],
    },
    body,
    resultCount: catalog.total,
  });
}

export function renderListingHtml(
  host: string,
  opts: {
    path: string;
    title: string;
    description: string;
    h1: string;
    intro: string;
    parts: Part[];
    page: number;
    links?: { slug: string; name: string }[];
    jsonLd: unknown;
  },
): string {
  const pages = Math.max(1, Math.ceil(opts.parts.length / 24));
  const page = Math.min(Math.max(1, opts.page), pages);
  const slice = opts.parts.slice((page - 1) * 24, page * 24);
  const body = `<main class="mx-auto max-w-6xl px-4 py-10">
<nav class="text-sm text-muted"><a href="/">Home</a> / <a href="/parts">Catalog</a></nav>
<h1 class="mt-2 font-display text-5xl">${escapeHtml(opts.h1)}</h1>
<p class="mt-4 max-w-3xl text-muted">${escapeHtml(opts.intro)}</p>
<div class="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">${slice.map(card).join("")}</div>
${pager(opts.path, page, pages)}
${
  opts.links
    ? `<ul class="mt-8 grid gap-1 text-sm">${opts.links
        .map((item) => `<li><a href="/parts/${escapeHtml(item.slug)}">${escapeHtml(item.name)}</a></li>`)
        .join("")}</ul>`
    : ""
}
</main>`;
  return layout({
    host,
    title: opts.title,
    description: opts.description,
    canonical: canonicalFor(opts.path, page),
    robots: "index,follow",
    jsonLd: opts.jsonLd,
    body,
  });
}

export function renderPartHtml(host: string, part: Part, related: Part[], siblings: Part[]): string {
  const content = enrichPart(part);
  const quote = isQuoteOnly(part);
  const shop = getPublicShopConfig();
  const vehicleLabel = part.vehicles.map(vehicleName).join(", ");
  const waText = quote
    ? quotePriceWhatsappMessage(part.name, part.sku, vehicleLabel)
    : productWhatsappMessage(part.name, part.sku, vehicleLabel);
  const body = `<main class="mx-auto max-w-6xl px-4 py-10">
<nav class="text-sm text-muted"><a href="/">Home</a> / <a href="/parts">Catalog</a> / ${escapeHtml(part.name)}</nav>
<div class="mt-6 grid gap-8 lg:grid-cols-2">
<img src="${escapeHtml(content.image)}" alt="${escapeHtml(part.name)}" width="800" height="600" class="w-full rounded-2xl border border-line object-contain p-6">
<div>
<p class="text-xs uppercase tracking-[0.18em] text-copper">${escapeHtml(part.quality)}</p>
<h1 class="mt-2 font-display text-5xl">${escapeHtml(part.name)}</h1>
<p class="mt-3 text-muted">${escapeHtml(content.description)}</p>
<p class="mt-4 font-display text-4xl">${quote ? "Price on request" : escapeHtml(npr(part.price))}</p>
<p class="mt-1 text-sm text-muted">Part number ${escapeHtml(part.sku)}${quote ? " · Price is available on request" : ` · ${part.stock} in stock`}</p>
<div class="mt-6 flex flex-wrap gap-3">
${
  quote
    ? ""
    : `<button type="button" data-add-cart="${escapeHtml(part.slug)}" data-stock="${part.stock}" class="h-12 rounded-full bg-copper px-8 text-sm text-white"${part.stock <= 0 ? " disabled" : ""}>${part.stock <= 0 ? "Out of stock" : "Add to dispatch list"}</button>`
}
<a href="${escapeHtml(whatsappHref(shop.whatsappE164, waText))}" data-demand="wa_click" data-dim="${escapeHtml(part.slug)}" data-extra="whatsapp" class="inline-flex h-12 items-center rounded-full border border-line px-5 text-sm">${quote ? "Ask for price on WhatsApp" : "Ask on WhatsApp"}</a>
${quote ? `<a href="/quote?part=${encodeURIComponent(part.name)}&sku=${encodeURIComponent(part.sku)}" class="inline-flex h-12 items-center rounded-full border border-line px-5 text-sm">Request a price</a>` : ""}
</div>
<h2 class="mt-8 font-display text-2xl">Fits</h2>
<ul class="mt-2 flex flex-wrap gap-2">${part.vehicles
    .map((slug) => `<li><a href="/vehicles/${escapeHtml(slug)}">${escapeHtml(vehicleName(slug))}</a></li>`)
    .join("")}</ul>
</div></div>
<article class="mt-10 max-w-3xl"><h2 class="font-display text-3xl">About this listing</h2>
${content.sections.map((section) => `<section class="mt-6"><h3 class="font-display text-2xl">${escapeHtml(section.heading)}</h3><p class="mt-2 text-muted">${escapeHtml(section.body)}</p></section>`).join("")}
</article>
<section class="mt-10"><h2 class="font-display text-3xl">Related pages</h2>
<ul class="mt-4 flex flex-wrap gap-2">${part.vehicles
    .map((slug) => `<li><a href="/vehicles/${escapeHtml(slug)}">${escapeHtml(vehicleName(slug))} parts</a></li>`)
    .join("")}<li><a href="/category/${escapeHtml(part.category)}">${escapeHtml(categoryBySlug(part.category)?.name ?? part.category)}</a></li></ul></section>
${siblings.length ? `<section class="mt-10"><h2 class="font-display text-3xl">Other parts for this vehicle</h2><div class="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">${siblings.map(card).join("")}</div></section>` : ""}
${related.length ? `<section class="mt-10"><h2 class="font-display text-3xl">Same system</h2><div class="mt-4 grid gap-3 sm:grid-cols-3">${related.map(card).join("")}</div></section>` : ""}
</main>`;
  return layout({
    host,
    title: content.title,
    description: content.description,
    canonical: abs(`/parts/${part.slug}`),
    robots: "index,follow",
    jsonLd: productPageJsonLd(part),
    body,
    partSlug: part.slug,
  });
}

export function renderSimpleHtml(
  host: string,
  opts: { title: string; description: string; canonical: string; h1: string; html: string; robots?: string; jsonLd?: unknown },
): string {
  return layout({
    host,
    title: opts.title,
    description: opts.description,
    canonical: opts.canonical,
    robots: opts.robots ?? "index,follow",
    jsonLd: opts.jsonLd,
    body: `<main class="mx-auto max-w-3xl px-4 py-12"><h1 class="font-display text-5xl">${escapeHtml(opts.h1)}</h1><div class="mt-6 space-y-4 text-muted">${opts.html}</div></main>`,
  });
}

export function renderNotFoundHtml(host: string, message: string): string {
  return layout({
    host,
    title: "Page not found — Nepal Auto World",
    description: message,
    canonical: abs("/"),
    robots: "noindex,follow",
    body: `<main class="mx-auto max-w-3xl px-4 py-16"><h1 class="font-display text-4xl">${escapeHtml(message)}</h1><p class="mt-4"><a href="/parts">Back to catalog</a></p></main>`,
  });
}

export { guideBySlug, guides, townBySlug, towns, partTypeBySlug, partTypeJsonLd, priceRange, vehicleBySlug };
