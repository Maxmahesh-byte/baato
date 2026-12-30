import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { quoteCatalog } from "./quote-catalog.ts";
import { catalogPage, filterCatalog, listingPart } from "./catalog-query.ts";
import { canonicalCatalogSearch, catalogCanonicalPath, catalogUrlNeedsRedirect, listingSearch } from "./catalog-url.ts";

describe("catalog query", () => {
  it("searches workshop terms and paginates without shipping every listing", () => {
    const brake = catalogPage(quoteCatalog, { q: "brake" });
    assert.ok(brake.total > 24);
    assert.equal(brake.parts.length, 24);
    assert.equal(brake.page, 1);
    assert.ok(brake.pages > 1);
    assert.ok(brake.parts.every((part) => part.body === ""));

    const shocker = filterCatalog(quoteCatalog, { q: "shocker" });
    assert.ok(shocker.length > 0);
    assert.ok(shocker.every((part) => /shock/i.test(`${part.name} ${part.lead} ${part.body}`)));

    const honda = catalogPage(quoteCatalog, { q: "Honda" });
    assert.ok(honda.total > 0);
    assert.ok(honda.parts.every((part) => part.vehicles.some((slug) => slug.includes("honda")) || /honda/i.test(part.name)));

    const second = catalogPage(quoteCatalog, { q: "brake", page: "2" });
    assert.equal(second.page, 2);
    assert.equal(catalogPage(quoteCatalog, { q: "brake", page: 2 as unknown as string }).page, 2);
  });

  it("keeps a compact listing payload", () => {
    const part = quoteCatalog[0]!;
    const listing = listingPart(part);
    assert.equal(listing.slug, part.slug);
    assert.equal(listing.lead, part.lead);
    assert.equal(listing.body, "");
    assert.deepEqual(listing.specs, []);
  });
});

describe("catalog URL canonicalization", () => {
  it("drops unused parameters and default pages", () => {
    assert.equal(canonicalCatalogSearch(new URLSearchParams("q=brake&utm_source=x")), "q=brake");
    assert.equal(canonicalCatalogSearch(new URLSearchParams("page=1")), "");
    assert.equal(canonicalCatalogSearch(new URLSearchParams("q=oil&page=2")), "q=oil&page=2");
    assert.equal(catalogUrlNeedsRedirect(new URL("https://nepalautoworld.com/parts?q=brake&fbclid=1")), null);
    assert.equal(catalogUrlNeedsRedirect(new URL("https://nepalautoworld.com/parts?q=brake")), null);
    assert.equal(listingSearch(new URL("https://nepalautoworld.com/vehicles/toyota-hilux?utm_source=google")), null);
    assert.equal(listingSearch(new URL("https://nepalautoworld.com/category/brakes?page=2")), null);
    assert.equal(catalogCanonicalPath({ page: "2" }), "/parts?page=2");
    assert.equal(catalogCanonicalPath({ q: "brake", page: "2" }), "/parts");
    assert.equal(catalogCanonicalPath({ vehicle: "toyota-hilux" }), "/parts");
  });
});
