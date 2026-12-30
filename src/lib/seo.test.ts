import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { indexableVehicles, partBySlug, parts, vehicles } from "./catalog.ts";
import { quoteCatalog } from "./quote-catalog.ts";
import {
  organizationNode,
  partTypeJsonLd,
  productPageJsonLd,
  robotsTxt,
  sitemapXml,
} from "./seo.ts";
import { SITE, SITE_ORIGIN_FALLBACK, siteOrigin } from "./site.ts";
import { indexablePartTypes, partsOfType, partTypeBySlug, partTypes } from "./part-types.ts";

describe("JSON-LD", () => {
  it("describes Nepal Auto World as an organization and an auto parts store", () => {
    const node = organizationNode();
    assert.ok(Array.isArray(node["@type"]));
    assert.ok(node["@type"].includes("Organization"));
    assert.ok(node["@type"].includes("AutoPartsStore"));
    assert.equal(node.name, SITE.legal);
    assert.equal(node.name, "Nepal Auto World");
    assert.equal(node.currenciesAccepted, "NPR");
    assert.equal(node.address.addressCountry, "NP");
  });

  it("reads the public origin from APP_ORIGIN and falls back in one place", () => {
    assert.equal(siteOrigin({ APP_ORIGIN: "https://shop.example/" }), "https://shop.example");
    assert.equal(siteOrigin({ APP_ORIGIN: "  " }), SITE_ORIGIN_FALLBACK);
    assert.equal(siteOrigin({ APP_ORIGIN: "not a url" }), SITE_ORIGIN_FALLBACK);
    assert.match(sitemapXml(["/garages"], "https://shop.example"), /https:\/\/shop\.example\/garages/);
    assert.match(robotsTxt("https://shop.example"), /Sitemap: https:\/\/shop\.example\/sitemap\.xml/);
  });

  it("puts NPR price, SKU, and availability on a product", () => {
    const part = partBySlug("pulsar-150-front-pads");
    assert.ok(part);
    const data = productPageJsonLd({ ...part, stock: 4 });
    const product = data["@graph"].find((node) => node["@type"] === "Product");
    assert.ok(product && "offers" in product);
    assert.equal("brand" in product, false);
    const offer = product.offers as {
      priceCurrency: string;
      price: number;
      availability: string;
      sku?: string;
    };
    assert.equal(product.sku, "BT-BR-150-F");
    assert.equal(offer.priceCurrency, "NPR");
    assert.equal(offer.price, part.price);
    assert.equal(offer.availability, "https://schema.org/InStock");

    const hidden = productPageJsonLd({ ...part, stock: 0 });
    const hiddenProduct = hidden["@graph"].find((node) => node["@type"] === "Product");
    assert.equal(
      (hiddenProduct as { offers: { availability: string } }).offers.availability,
      "https://schema.org/OutOfStock",
    );

    const crumbs = data["@graph"].find((node) => node["@type"] === "BreadcrumbList");
    assert.ok(crumbs && "itemListElement" in crumbs);
    const items = crumbs.itemListElement as { position: number; name: string; item: string }[];
    assert.deepEqual(
      items.map((item) => item.position),
      [1, 2, 3],
    );
    assert.equal(items[2].name, part.name);
    assert.ok(items[2].item.endsWith(`/parts/${part.slug}`));
  });

  it("does not claim a price, stock, or preorder for a quote-only part", async () => {
    const { quotePartBySlug } = await import("./quote-catalog.ts");
    const part = quotePartBySlug("honda-xr150l-clutch-quote");
    assert.ok(part);
    const data = productPageJsonLd(part);
    const product = data["@graph"].find((node) => node["@type"] === "Product") as Record<string, unknown>;
    assert.equal("offers" in product, false);
    assert.equal("brand" in product, false);
    assert.match(String(product.image), /cat-engine\.svg$/);
    const { partShareMeta } = await import("./seo.ts");
    const meta = partShareMeta(part);
    assert.match(String(meta.find((item) => "title" in item)?.title), /Honda XR150L clutch plate set in Nepal/);
  });
});

describe("sitemap and robots", () => {
  it("lists every stocked vehicle and product and leaves the desk and API out", () => {
    const xml = sitemapXml(undefined, SITE_ORIGIN_FALLBACK);
    assert.equal(readFileSync(new URL("../../public/sitemap.xml", import.meta.url), "utf8"), xml);
    assert.match(xml, /\/garages</);
    assert.match(xml, /\/garages\/join</);
    assert.match(xml, /\/garages\/koteshwor</);
    assert.match(xml, /\/nepal</);
    assert.match(xml, /\/nepal\/pokhara</);
    for (const vehicle of indexableVehicles())
      assert.match(xml, new RegExp(`/vehicles/${vehicle.slug}<`));
    assert.match(xml, /\/ev-parts</);
    assert.match(xml, /\/vehicles</);
    assert.match(xml, /\/quote</);
    assert.match(xml, /\/guides</);
    assert.match(xml, /\/guides\/ask-with-a-photo</);
    for (const part of parts) assert.match(xml, new RegExp(`/parts/${part.slug}<`));
    for (const part of quoteCatalog) assert.match(xml, new RegExp(`/parts/${part.slug}<`));
    assert.equal(xml.includes("/admin"), false);
    assert.equal(xml.includes("/api"), false);
    assert.ok(vehicles.length > 0);
  });

  it("tells crawlers to skip /admin and /api", () => {
    const robots = readFileSync(new URL("../../public/robots.txt", import.meta.url), "utf8");
    assert.equal(robots, robotsTxt(SITE_ORIGIN_FALLBACK));
    assert.match(robots, /Disallow: \/admin/);
    assert.match(robots, /Disallow: \/api/);
    assert.match(robots, new RegExp(`Sitemap: ${SITE_ORIGIN_FALLBACK.replaceAll(".", "\\.")}/sitemap\\.xml`));
  });

  it("keeps the production robots file pointing at nepalautoworld.com", () => {
    const robots = robotsTxt(SITE_ORIGIN_FALLBACK);
    assert.match(robots, /Allow: \//);
    assert.match(robots, /Sitemap: https:\/\/nepalautoworld.com\/sitemap.xml/);
    assert.equal(/^Disallow: \/$/m.test(robots), false);
  });
});

describe("part-type price pages", () => {
  it("never collide with a part slug", () => {
    for (const type of partTypes) assert.equal(partBySlug(type.slug), undefined, type.slug);
  });

  it("show NPR Product offers only for catalog SKUs, plus FAQ and breadcrumbs", () => {
    const type = partTypeBySlug("brake-pads-price-in-nepal");
    assert.ok(type);
    const items = partsOfType(type);
    assert.ok(items.length > 0);
    const data = partTypeJsonLd(type, items);
    const list = data["@graph"].find((node) => node["@type"] === "ItemList") as
      | { itemListElement: { item: { offers: { priceCurrency: string; price: number } } }[] }
      | undefined;
    assert.ok(list);
    assert.equal(list.itemListElement.length, items.length);
    for (const entry of list.itemListElement) assert.equal(entry.item.offers.priceCurrency, "NPR");
    const liveItems = partsOfType(type, quoteCatalog);
    const liveData = partTypeJsonLd(type, liveItems);
    const liveList = liveData["@graph"].find((node) => node["@type"] === "ItemList") as
      | { itemListElement: { item: { offers?: { priceCurrency: string } } }[] }
      | undefined;
    assert.ok(liveList);
    assert.equal(liveList.itemListElement.length, liveItems.length);
    for (const entry of liveList.itemListElement) assert.equal(entry.item.offers, undefined);
    assert.ok(data["@graph"].some((node) => node["@type"] === "FAQPage"));
    assert.ok(data["@graph"].some((node) => node["@type"] === "BreadcrumbList"));
  });

  it("keeps price-less guide pages out of the sitemap and structured offers", () => {
    const xml = sitemapXml(undefined, SITE_ORIGIN_FALLBACK);
    for (const type of partTypes) {
      const has = partsOfType(type, [...parts, ...quoteCatalog]).length > 0;
      assert.equal(xml.includes(`/parts/${type.slug}<`), has, type.slug);
      if (!has) {
        const data = partTypeJsonLd(type, []);
        assert.equal(
          data["@graph"].some((node) => node["@type"] === "ItemList"),
          false,
        );
      }
    }
    assert.ok(indexablePartTypes().length >= 5);
    assert.equal(xml.includes("/parts/clutch-plates-price-in-nepal<"), true);
  });

  it("lists every vehicle, including EVs, with a known kind", () => {
    const kinds = new Set(["Motorcycle", "Scooter", "Car", "Jeep"]);
    for (const vehicle of vehicles) assert.ok(kinds.has(vehicle.kind), vehicle.slug);
    assert.ok(vehicles.some((v) => v.slug === "byd-atto-3" && v.ev));
    assert.equal(new Set(vehicles.map((v) => v.slug)).size, vehicles.length);
  });
});
