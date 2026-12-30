import { categories, categoryBySlug, vehicleBySlug, vehicles } from "./catalog.ts";
import { isPrivateStorePath } from "./cloudflare-http.ts";
import { getSql } from "./db.ts";
import { listActiveGarageSummaries, publicGarage } from "./garages.server.ts";
import {
  guideBySlug,
  guides,
  renderCatalogHtml,
  renderHomeHtml,
  renderListingHtml,
  renderNotFoundHtml,
  renderPartHtml,
  renderSimpleHtml,
  towns,
  townBySlug,
  partTypeBySlug,
  partTypeJsonLd,
} from "./public-html.ts";
import { abs, contactEmail, SITE } from "./site.ts";
import {
  listStorefrontParts,
  storefrontFeatured,
  storefrontPart,
  storefrontRelated,
} from "./storefront.server.ts";
import { breadcrumbNode } from "./seo.ts";
import { whatsappHref } from "./checkout.ts";
import { getPublicShopConfig } from "./shop.server.ts";
import { generalWhatsappMessage, quoteWhatsappMessage } from "./whatsapp.ts";

function html(body: string, status = 200): Response {
  return new Response(body, {
    status,
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

function pageNumber(url: URL): number {
  const raw = String(url.searchParams.get("page") ?? "").replace(/^"+|"+$/g, "");
  const page = Number(raw);
  return Number.isInteger(page) && page > 0 ? page : 1;
}

export async function renderPublicStorePage(url: URL, host: string, method: string): Promise<Response | null> {
  const verb = method.toUpperCase();
  if (verb !== "GET" && verb !== "HEAD") return null;
  if (isPrivateStorePath(url.pathname)) return null;
  if (url.pathname === "/robots.txt" || url.pathname === "/sitemap.xml") return null;

  const path = url.pathname.replace(/\/+$/, "") || "/";

  if (path === "/") {
    const sql = await getSql();
    const [featured, garages] = await Promise.all([storefrontFeatured(), listActiveGarageSummaries(sql)]);
    return html(renderHomeHtml(host, featured, garages));
  }

  if (path === "/parts") {
    return html(renderCatalogHtml(host, await listStorefrontParts(), url.searchParams));
  }

  const partMatch = path.match(/^\/parts\/([^/]+)$/);
  if (partMatch) {
    const slug = decodeURIComponent(partMatch[1] ?? "");
    const type = partTypeBySlug(slug);
    if (type) {
      const items = (await listStorefrontParts()).filter(type.match);
      return html(
        renderListingHtml(host, {
          path: `/parts/${type.slug}`,
          title: `${type.name} price in Nepal | Nepal Auto World`,
          description: type.intro,
          h1: `${type.name} price in Nepal`,
          intro: type.intro,
          parts: items,
          page: pageNumber(url),
          links: items.map((part) => ({ slug: part.slug, name: part.name })),
          jsonLd: partTypeJsonLd(type, items),
        }),
      );
    }
    const part = await storefrontPart(slug);
    if (!part) return html(renderNotFoundHtml(host, "Part not listed"), 404);
    const related = await storefrontRelated(part);
    return html(renderPartHtml(host, part, related.items, related.siblings));
  }

  const categoryMatch = path.match(/^\/category\/([^/]+)$/);
  if (categoryMatch) {
    const category = categoryBySlug(decodeURIComponent(categoryMatch[1] ?? ""));
    if (!category) return html(renderNotFoundHtml(host, "Unknown category"), 404);
    const items = (await listStorefrontParts()).filter((part) => part.category === category.slug);
    return html(
      renderListingHtml(host, {
        path: `/category/${category.slug}`,
        title: `${category.name} in Nepal — Nepal Auto World`,
        description: `${category.blurb} ${category.copy.slice(0, 140)}`,
        h1: category.name,
        intro: category.copy,
        parts: items,
        page: pageNumber(url),
        links: items.map((part) => ({ slug: part.slug, name: part.name })),
        jsonLd: {
          "@context": "https://schema.org",
          "@graph": [
            breadcrumbNode([
              { name: "Home", path: "/" },
              { name: "Catalog", path: "/parts" },
              { name: category.name, path: `/category/${category.slug}` },
            ]),
          ],
        },
      }),
    );
  }

  if (path === "/vehicles") {
    return html(
      renderSimpleHtml(host, {
        title: "Parts by vehicle — Nepal Auto World",
        description: "Browse motorcycle, car, and EV models common in Nepal, then open the parts page for that vehicle.",
        canonical: abs("/vehicles"),
        h1: "Parts by vehicle",
        html: `<ul class="grid gap-2">${vehicles
          .map((vehicle) => `<li><a href="/vehicles/${vehicle.slug}">${vehicle.name}</a></li>`)
          .join("")}</ul>`,
      }),
    );
  }

  const vehicleMatch = path.match(/^\/vehicles\/([^/]+)$/);
  if (vehicleMatch) {
    const vehicle = vehicleBySlug(decodeURIComponent(vehicleMatch[1] ?? ""));
    if (!vehicle) return html(renderNotFoundHtml(host, "Vehicle not listed yet"), 404);
    const items = (await listStorefrontParts()).filter((part) => part.vehicles.includes(vehicle.slug));
    return html(
      renderListingHtml(host, {
        path: `/vehicles/${vehicle.slug}`,
        title: `${vehicle.name} spare parts in Nepal — Nepal Auto World`,
        description: vehicle.intro,
        h1: `${vehicle.name} parts`,
        intro: `${vehicle.intro} ${vehicle.notes.join(" ")}`,
        parts: items,
        page: pageNumber(url),
        links: items.map((part) => ({ slug: part.slug, name: part.name })),
        jsonLd: {
          "@context": "https://schema.org",
          "@graph": [
            breadcrumbNode([
              { name: "Home", path: "/" },
              { name: "Catalog", path: "/parts" },
              { name: vehicle.name, path: `/vehicles/${vehicle.slug}` },
            ]),
            {
              "@type": "ItemList",
              name: `${vehicle.name} parts`,
              itemListElement: items.map((part, index) => ({
                "@type": "ListItem",
                position: index + 1,
                name: part.name,
                url: abs(`/parts/${part.slug}`),
              })),
            },
          ],
        },
      }),
    );
  }

  if (path === "/about") {
    return html(
      renderSimpleHtml(host, {
        title: "About Nepal Auto World",
        description: "Nepal Auto World sells motorcycle, car, and EV parts by model and delivers across Nepal.",
        canonical: abs("/about"),
        h1: "A parts shop for bikes, cars, and EVs.",
        html: `<p>${SITE.name} is operated by ${SITE.operator}, ${SITE.address}. The shop sells motorcycle and car parts for models that are common in Nepal.</p><p><a href="/contact">Contact the shop</a></p>`,
      }),
    );
  }

  if (path === "/faq") {
    return html(
      renderSimpleHtml(host, {
        title: "Questions — Nepal Auto World",
        description: "Answers about fitment, delivery, cash on delivery, and how Nepal Auto World lists parts.",
        canonical: abs("/faq"),
        h1: "Questions",
        html: `<p>We confirm the delivery time when you order. Cash on delivery is available. If you are not sure a part fits, ask before you order.</p><p><a href="/parts">Open the catalog</a></p>`,
      }),
    );
  }

  if (path === "/privacy") {
    return html(
      renderSimpleHtml(host, {
        title: "Privacy — Nepal Auto World",
        description: "How Nepal Auto World uses order details and anonymous demand counts.",
        canonical: abs("/privacy"),
        h1: "What the shop keeps",
        html: `<p>The shop keeps order details for delivery and daily demand counts for searches, part views, and quote clicks. Emails and phone numbers typed into search are removed.</p>`,
      }),
    );
  }

  if (path === "/contact") {
    const shop = getPublicShopConfig();
    const email = contactEmail();
    return html(
      renderSimpleHtml(host, {
        title: "Contact Nepal Auto World",
        description: "WhatsApp, email, or write to Nepal Auto World in Kathmandu about a part or a delivery.",
        canonical: abs("/contact"),
        h1: "Contact Nepal Auto World",
        html: `<p>${SITE.operator}, ${SITE.address}.</p><p><a href="${whatsappHref(shop.whatsappE164, generalWhatsappMessage())}">WhatsApp the shop</a></p>${
          email ? `<p>Email ${email}</p>` : ""
        }`,
      }),
    );
  }

  if (path === "/quote") {
    const shop = getPublicShopConfig();
    const message = quoteWhatsappMessage({
      vehicle: url.searchParams.get("vehicle") || "",
      year: "",
      part: url.searchParams.get("part") || "",
      photoKind: "part",
    });
    return html(
      renderSimpleHtml(host, {
        title: "Photo quote for a part — Nepal Auto World",
        description: "Ask Nepal Auto World for a part quote on WhatsApp or email. Add the vehicle details, then attach a photo.",
        canonical: abs("/quote"),
        h1: "Photo quote",
        html: `<p>Send the vehicle, the year, and a photo of the old part.</p><p><a href="${whatsappHref(shop.whatsappE164, message)}" data-demand="quote_request" data-dim="quote">Send a photo quote on WhatsApp</a></p>`,
      }),
    );
  }

  if (path === "/guides") {
    return html(
      renderSimpleHtml(host, {
        title: "Maintenance guides — Nepal Auto World",
        description: "Short guides for asking about a part and keeping common Nepal vehicles running.",
        canonical: abs("/guides"),
        h1: "Maintenance guides",
        html: `<ul>${guides.map((guide) => `<li><a href="/guides/${guide.slug}">${guide.title}</a><p>${guide.description}</p></li>`).join("")}</ul>`,
      }),
    );
  }

  const guideMatch = path.match(/^\/guides\/([^/]+)$/);
  if (guideMatch) {
    const guide = guideBySlug(decodeURIComponent(guideMatch[1] ?? ""));
    if (!guide) return html(renderNotFoundHtml(host, "Guide not found"), 404);
    return html(
      renderSimpleHtml(host, {
        title: `${guide.title} — Nepal Auto World`,
        description: guide.description,
        canonical: abs(`/guides/${guide.slug}`),
        h1: guide.title,
        html: guide.sections.map((section) => `<h2>${section.heading}</h2><p>${section.body}</p>`).join(""),
      }),
    );
  }

  if (path === "/nepal") {
    return html(
      renderSimpleHtml(host, {
        title: "Delivery by town — Nepal Auto World",
        description: "Nepal Auto World delivers parts across Nepal. Open a town page for the local note.",
        canonical: abs("/nepal"),
        h1: "Delivery by town",
        html: `<ul>${towns.map((town) => `<li><a href="/nepal/${town.slug}">${town.name}</a></li>`).join("")}</ul>`,
      }),
    );
  }

  const townMatch = path.match(/^\/nepal\/([^/]+)$/);
  if (townMatch) {
    const town = townBySlug(decodeURIComponent(townMatch[1] ?? ""));
    if (!town) return html(renderNotFoundHtml(host, "Town not listed"), 404);
    return html(
      renderSimpleHtml(host, {
        title: `${town.name} parts delivery — Nepal Auto World`,
        description: town.promise,
        canonical: abs(`/nepal/${town.slug}`),
        h1: `${town.name} delivery`,
        html: `<p>${town.promise}</p><p><a href="/parts">Browse parts</a></p>`,
      }),
    );
  }

  if (path === "/ev-parts") {
    return html(
      renderSimpleHtml(host, {
        title: "EV parts in Nepal — Nepal Auto World",
        description: "Cabin filters, brake pads, wipers, and 12 V batteries for common electric cars in Nepal.",
        canonical: abs("/ev-parts"),
        h1: "EV parts",
        html: `<p>Electric cars still use cabin filters, wipers, tyres, brake pads, and a 12 V battery.</p><p><a href="/vehicles/byd-atto-3">BYD Atto 3</a> · <a href="/vehicles">All vehicles</a></p>`,
      }),
    );
  }

  if (path === "/garages" || path === "/garages/join") {
    const sql = await getSql();
    const garages = path === "/garages" ? await listActiveGarageSummaries(sql) : [];
    return html(
      renderSimpleHtml(host, {
        title: path === "/garages" ? "Garages — Nepal Auto World" : "Join as a garage — Nepal Auto World",
        description: "Nepal Auto World garage bays and the workshop application.",
        canonical: abs(path),
        h1: path === "/garages" ? "Garages" : "Workshop application",
        html:
          path === "/garages"
            ? `<ul>${garages.map((garage) => `<li><a href="/garages/${garage.slug}">${garage.name} · ${garage.town}</a></li>`).join("")}</ul><p><a href="/garages/join">Apply to join</a></p>`
            : `<p>Workshops can apply to join. A bay is listed only after it is accepted.</p><p><a href="/contact">Contact the shop</a></p>`,
      }),
    );
  }

  const garageMatch = path.match(/^\/garages\/([^/]+)$/);
  if (garageMatch) {
    const garage = await publicGarage(await getSql(), decodeURIComponent(garageMatch[1] ?? ""));
    if (!garage) return html(renderNotFoundHtml(host, "Garage not listed"), 404);
    return html(
      renderSimpleHtml(host, {
        title: `${garage.name} — Nepal Auto World`,
        description: `${garage.name} in ${garage.town}. Labour prices are listed on this page. Parts are billed separately.`,
        canonical: abs(`/garages/${garage.slug}`),
        h1: garage.name,
        html: `<p>${garage.town}</p><p>${garage.address}</p><p><a href="/quote">Ask about a part</a></p>`,
      }),
    );
  }

  if (path === "/orders/lookup") return null;
  return null;
}
