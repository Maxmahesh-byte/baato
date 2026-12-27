import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { categories, isQuoteOnly, parts, vehicles } from "./catalog.ts";
import { quoteCatalog, quoteCatalogCounts, quotePartBySku, quotePartBySlug } from "./quote-catalog.ts";
import { partTypes } from "./part-types.ts";

describe("quote-only catalog", () => {
  it("lists a broad set of distinct useful parts", () => {
    assert.ok(quoteCatalog.length >= 150, `only ${quoteCatalog.length} listings`);
    assert.ok(quoteCatalog.length <= 300, `too many listings: ${quoteCatalog.length}`);
    assert.equal(new Set(quoteCatalog.map((part) => part.slug)).size, quoteCatalog.length);
    assert.equal(new Set(quoteCatalog.map((part) => part.sku.toLowerCase())).size, quoteCatalog.length);
    const sampleSlugs = new Set(parts.map((part) => part.slug));
    const typeSlugs = new Set(partTypes.map((type) => type.slug));
    for (const part of quoteCatalog) {
      assert.equal(sampleSlugs.has(part.slug), false, part.slug);
      assert.equal(typeSlugs.has(part.slug), false, part.slug);
      assert.equal(isQuoteOnly(part), true);
      assert.equal(part.price, 0);
      assert.equal(part.stock, 0);
      assert.ok(categories.some((category) => category.slug === part.category), part.category);
      assert.ok(part.vehicles.every((slug) => vehicles.some((vehicle) => vehicle.slug === slug)), part.slug);
      assert.match(part.lead, /Price is available on request/);
      assert.equal(quotePartBySlug(part.slug)?.sku, part.sku);
      assert.equal(quotePartBySku(part.sku)?.slug, part.slug);
    }
    const counts = quoteCatalogCounts();
    assert.ok((counts.brakes ?? 0) > 10);
    assert.ok((counts.filters ?? 0) > 10);
    assert.ok(quoteCatalog.some((part) => part.vehicles.includes("byd-atto-3")));
    assert.ok(quoteCatalog.some((part) => part.vehicles.includes("bajaj-pulsar-150")));
    assert.ok(quoteCatalog.some((part) => part.vehicles.includes("toyota-hilux")));
  });

  it("does not invent OEM numbers or claim stock", () => {
    for (const part of quoteCatalog) {
      const text = `${part.name} ${part.lead} ${part.body} ${part.specs.map((spec) => spec.value).join(" ")}`;
      assert.equal(/in stock/i.test(text), false, part.slug);
      assert.equal(/genuine manufacturer/i.test(text) && !/not sold as a genuine/i.test(text), false, part.slug);
      assert.equal(/\b[0-9]{5}-[A-Z0-9]{3,}\b/.test(text), false, part.slug);
    }
  });
});
