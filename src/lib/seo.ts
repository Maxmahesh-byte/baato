import { categories, indexableVehicles, isQuoteOnly, parts, type Part } from "./catalog.ts";
import { enrichPart } from "./part-content.ts";
import { quoteCatalog } from "./quote-catalog.ts";
import { guides } from "./guides.ts";
import { seededGarageSlugs } from "./garages.ts";
import { towns } from "./nepal.ts";
import { indexablePartTypes, type PartType } from "./part-types.ts";
import { abs, contactEmail, siteOrigin, SITE } from "./site.ts";

export type Crumb = { name: string; path: string };

export function breadcrumbNode(crumbs: Crumb[]) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((crumb, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: crumb.name,
      item: abs(crumb.path),
    })),
  };
}

export function organizationNode(email = contactEmail()) {
  return {
    "@type": ["Organization", "AutoPartsStore"],
    name: SITE.legal,
    url: SITE.url,
    description: SITE.description,
    email: email || undefined,
    currenciesAccepted: "NPR",
    paymentAccepted: "Cash on delivery",
    areaServed: { "@type": "Country", name: "Nepal" },
    address: {
      "@type": "PostalAddress",
      streetAddress: "Ward 7, Pannahiti Marg",
      addressLocality: SITE.city,
      addressCountry: SITE.country,
    },
  };
}

export function productNode(part: Part) {
  const content = enrichPart(part);
  const node: Record<string, unknown> = {
    "@type": "Product",
    name: part.name,
    sku: part.sku,
    image: abs(content.image),
    description: content.description,
    category: part.category,
  };
  if (!isQuoteOnly(part)) {
    node.offers = {
      "@type": "Offer",
      url: abs(`/parts/${part.slug}`),
      priceCurrency: "NPR",
      price: part.price,
      availability: part.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      seller: { "@type": "Organization", name: SITE.legal },
    };
  }
  return node;
}

export function productPageJsonLd(part: Part) {
  const content = enrichPart(part);
  return {
    "@context": "https://schema.org",
    "@graph": [
      breadcrumbNode([
        { name: "Home", path: "/" },
        { name: "Catalog", path: "/parts" },
        { name: part.name, path: `/parts/${part.slug}` },
      ]),
      productNode(part),
      {
        "@type": "FAQPage",
        mainEntity: content.faqs.map((faq) => ({
          "@type": "Question",
          name: faq.q,
          acceptedAnswer: { "@type": "Answer", text: faq.a },
        })),
      },
    ],
  };
}

export function partShareMeta(part: Part) {
  const content = enrichPart(part);
  const image = abs(content.image);
  return [
    { title: content.title },
    { name: "description", content: content.description },
    { property: "og:title", content: content.title },
    { property: "og:description", content: content.description },
    { property: "og:type", content: "product" },
    { property: "og:url", content: abs(`/parts/${part.slug}`) },
    { property: "og:image", content: image },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "twitter:title", content: content.title },
    { name: "twitter:description", content: content.description },
    { name: "twitter:image", content: image },
  ];
}

export function partTypeJsonLd(type: PartType, items: Part[]) {
  return {
    "@context": "https://schema.org",
    "@graph": [
      breadcrumbNode([
        { name: "Home", path: "/" },
        { name: "Catalog", path: "/parts" },
        { name: `${type.name} price in Nepal`, path: `/parts/${type.slug}` },
      ]),
      ...(items.length
        ? [
            {
              "@type": "ItemList",
              name: `${type.name} price in Nepal`,
              itemListElement: items.map((part, index) => ({
                "@type": "ListItem",
                position: index + 1,
                item: productNode(part),
              })),
            },
          ]
        : []),
      {
        "@type": "FAQPage",
        mainEntity: type.faq.map((faq) => ({
          "@type": "Question",
          name: faq.q,
          acceptedAnswer: { "@type": "Answer", text: faq.a },
        })),
      },
    ],
  };
}

export function homeJsonLd(faqs: { q: string; a: string }[], email?: string) {
  return {
    "@context": "https://schema.org",
    "@graph": [
      organizationNode(email),
      {
        "@type": "WebSite",
        name: SITE.name,
        url: SITE.url,
        potentialAction: {
          "@type": "SearchAction",
          target: `${SITE.url}/parts?q={search_term_string}`,
          "query-input": "required name=search_term_string",
        },
      },
      {
        "@type": "FAQPage",
        mainEntity: faqs.map((faq) => ({
          "@type": "Question",
          name: faq.q,
          acceptedAnswer: { "@type": "Answer", text: faq.a },
        })),
      },
    ],
  };
}

export function indexablePaths(): string[] {
  return [
    "/",
    "/parts",
    "/faq",
    "/about",
    "/contact",
    "/quote",
    "/privacy",
    "/ev-parts",
    "/vehicles",
    "/guides",
    ...guides.map((guide) => `/guides/${guide.slug}`),
    "/garages",
    "/garages/join",
    ...seededGarageSlugs.map((slug) => `/garages/${slug}`),
    "/nepal",
    ...towns.map((town) => `/nepal/${town.slug}`),
    "/orders/lookup",
    ...categories.map((category) => `/category/${category.slug}`),
    ...indexableVehicles().map((vehicle) => `/vehicles/${vehicle.slug}`),
    ...parts.map((part) => `/parts/${part.slug}`),
    ...quoteCatalog.map((part) => `/parts/${part.slug}`),
    ...indexablePartTypes().map((type) => `/parts/${type.slug}`),
  ];
}

function xmlEscape(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

export function sitemapXml(paths: string[] = indexablePaths(), origin = siteOrigin()): string {
  const root = origin.replace(/\/+$/, "");
  const urls = paths
    .map((path) => `  <url><loc>${xmlEscape(`${root}${path === "/" ? "/" : path}`)}</loc></url>`)
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}

export function robotsTxt(origin = siteOrigin()): string {
  const root = origin.replace(/\/+$/, "");
  return `User-agent: *
Allow: /
Disallow: /admin
Disallow: /api

Sitemap: ${root}/sitemap.xml
`;
}

export function jsonLdScript(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
