import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { enrichPart } from "./part-content.ts";
import { quoteCatalog, quotePartBySlug } from "./quote-catalog.ts";

describe("part page content", () => {
  it("gives every catalog listing a Nepal search title and a distinct description", () => {
    const descriptions = new Set<string>();
    for (const part of quoteCatalog) {
      const content = enrichPart(part);
      assert.match(content.title, /in Nepal/);
      assert.match(content.title, /Nepal Auto World/);
      assert.equal(content.title.includes("Price on request"), false);
      assert.ok(content.description.length > 40, part.slug);
      assert.ok(content.sections.length >= 3, part.slug);
      descriptions.add(content.description);
    }
    assert.equal(descriptions.size, quoteCatalog.length);
  });

  it("does not leave placeholder wording or repeat price-on-request copy", () => {
    const banned = [/named vehicle/i, /named model/i, /named bike/i, /named car/i, /listed vehicle/i];
    for (const part of quoteCatalog) {
      const content = enrichPart(part);
      const text = [
        content.title,
        content.description,
        content.shopNote,
        ...content.sections.map((section) => `${section.heading} ${section.body}`),
        ...content.faqs.map((faq) => `${faq.q} ${faq.a}`),
      ].join("\n");
      for (const pattern of banned) assert.equal(pattern.test(text), false, `${part.slug}: ${pattern}`);
      const priceMentions = text.match(/price on request|price is available on request/gi) ?? [];
      assert.ok(priceMentions.length <= 1, `${part.slug}: ${priceMentions.join(", ")}`);
      assert.match(text, new RegExp(part.vehicles[0] ? content.searchName.split(" ")[0] : "Nepal"));
    }
  });

  it("keeps chain and clutch pages on the matching illustration", () => {
    const chain = quotePartBySlug("bajaj-pulsar-150-chain-quote");
    const clutch = quotePartBySlug("honda-xr150l-clutch-quote");
    assert.ok(chain && clutch);
    assert.equal(enrichPart(chain).image, "/media/cat-chains.svg");
    assert.equal(enrichPart(clutch).image, "/media/cat-engine.svg");
    assert.match(enrichPart(chain).title, /Bajaj Pulsar 150 chain kit in Nepal/);
  });
});
