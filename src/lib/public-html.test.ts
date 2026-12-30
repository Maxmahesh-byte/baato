import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { quoteCatalog } from "./quote-catalog.ts";
import { renderCatalogHtml, renderHomeHtml, renderPartHtml } from "./public-html.ts";

describe("cheap public HTML", () => {
  it("keeps search results, titles, canonicals, and JSON-LD in the first HTML", () => {
    const html = renderCatalogHtml("nepalautoworld.com", quoteCatalog, new URLSearchParams("q=brake&utm_source=google"));
    assert.match(html, /<title>Vehicle parts catalog — Nepal Auto World<\/title>/);
    assert.match(html, /rel="canonical" href="https:\/\/nepalautoworld.com\/parts"/);
    assert.match(html, /Search: brake/);
    assert.match(html, /application\/ld\+json/);
    assert.match(html, /\/parts\/bajaj-pulsar-150-front-pads-quote/);
    assert.match(html, /page=2/);
    assert.equal(html.includes("utm_source"), false);
  });

  it("gives page 2 a self canonical and crawlable part links", () => {
    const html = renderCatalogHtml("nepalautoworld.com", quoteCatalog, new URLSearchParams("page=2"));
    assert.match(html, /rel="canonical" href="https:\/\/nepalautoworld.com\/parts\?page=2"/);
    assert.match(html, /href="\/parts\?page=3"/);
    assert.match(html, /href="\/parts\//);
  });

  it("keeps a part page crawlable with product structured data", () => {
    const part = quoteCatalog.find((item) => item.slug === "bajaj-pulsar-150-front-pads-quote");
    assert.ok(part);
    const html = renderPartHtml("nepalautoworld.com", part, [], []);
    assert.match(html, /<h1[^>]*>Bajaj Pulsar 150 front brake pads<\/h1>/);
    assert.match(html, /"@type":"Product"/);
    assert.match(html, /Ask for price on WhatsApp/);
    assert.match(html, /rel="canonical" href="https:\/\/nepalautoworld.com\/parts\/bajaj-pulsar-150-front-pads-quote"/);
  });

  it("renders the homepage without the full catalog payload", () => {
    const html = renderHomeHtml("nepalautoworld.com", quoteCatalog.slice(0, 4), []);
    assert.match(html, /Parts for bikes, scooters, cars and EVs in Nepal/);
    assert.ok(html.length < 80000);
  });
});
