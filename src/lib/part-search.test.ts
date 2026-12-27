import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { findPart } from "./checkout.ts";
import { quoteCatalog, quotePartBySlug } from "./quote-catalog.ts";
import {
  compactPartNumber,
  expandSearchQuery,
  matchingVehicles,
  partMatchesQuery,
  searchHint,
} from "./part-search.ts";

describe("OEM and workshop search", () => {
  it("ignores spaces and hyphens in part numbers", () => {
    const part = findPart("pulsar-150-chain-kit");
    assert.ok(part);
    assert.equal(compactPartNumber("BT-CH-150-428"), "btch150428");
    assert.equal(partMatchesQuery(part, "BT CH 150 428"), true);
    assert.equal(partMatchesQuery(part, "btch150428"), true);
    assert.equal(partMatchesQuery(part, "BT-CH-150"), true);
  });

  it("maps confident workshop names onto catalog wording", () => {
    assert.equal(searchHint("shocker"), "shock absorber");
    assert.equal(searchHint("chimta bush"), "control arm bush, control arm");
    assert.equal(searchHint("head gaski"), "head gasket");
    assert.equal(searchHint("क्लच प्लेट"), "clutch plate");
    assert.equal(searchHint("कमानी"), "leaf spring");
    assert.equal(searchHint("jhola"), null);
    const pads = findPart("pulsar-150-front-pads");
    assert.ok(pads);
    assert.equal(partMatchesQuery(pads, "disc pad"), true);
    const clutchQuery = expandSearchQuery("clutch plate");
    assert.ok(clutchQuery.terms.includes("clutch plate"));
  });

  it("finds a vehicle by model name", () => {
    const hits = matchingVehicles("Alto");
    assert.ok(hits.some((vehicle) => vehicle.slug === "suzuki-alto"));
  });

  it("matches a vehicle and a part in any word order", () => {
    const sample = findPart("pulsar-150-chain-kit");
    const listed = quotePartBySlug("bajaj-pulsar-150-chain-quote");
    assert.ok(sample);
    assert.ok(listed);
    for (const part of [sample, listed]) {
      assert.equal(partMatchesQuery(part, "pulsar"), true, part.slug);
      assert.equal(partMatchesQuery(part, "chain"), true, part.slug);
      assert.equal(partMatchesQuery(part, "pulsar chain"), true, part.slug);
      assert.equal(partMatchesQuery(part, "chain pulsar"), true, part.slug);
    }
    const pads = quotePartBySlug("bajaj-pulsar-150-front-pads-quote");
    assert.ok(pads);
    assert.equal(partMatchesQuery(pads, "pulsar chain"), false);
    const altoOil = quoteCatalog.find((part) => part.slug === "suzuki-alto-oil-filter-quote");
    assert.ok(altoOil);
    assert.equal(partMatchesQuery(altoOil, "alto oil"), true);
    assert.equal(partMatchesQuery(altoOil, "oil alto"), true);
  });

  it("requires every vehicle and part word, including aliases", () => {
    const altoPads = quotePartBySlug("suzuki-alto-front-pads-quote");
    const pulsarPads = quotePartBySlug("bajaj-pulsar-150-front-pads-quote");
    const altoOil = quotePartBySlug("suzuki-alto-oil-filter-quote");
    const altoShock = quotePartBySlug("suzuki-alto-shock-quote");
    assert.ok(altoPads && pulsarPads && altoOil && altoShock);
    for (const query of ["brake pads alto", "alto brake pads", "alto disc pad", "disc pad alto"]) {
      assert.equal(partMatchesQuery(altoPads, query), true, query);
      assert.equal(partMatchesQuery(pulsarPads, query), false, query);
      assert.equal(partMatchesQuery(altoOil, query), false, query);
    }
    assert.equal(partMatchesQuery(altoPads, "brake pads"), true);
    assert.equal(partMatchesQuery(pulsarPads, "brake pads"), true);
    assert.equal(partMatchesQuery(altoShock, "alto shocker"), true);
    assert.equal(partMatchesQuery(altoShock, "shocker alto"), true);
    assert.equal(partMatchesQuery(altoPads, "alto shocker"), false);
    assert.equal(partMatchesQuery(altoPads, "क्लच प्लेट"), false);
    const clutch = quotePartBySlug("bajaj-pulsar-150-clutch-quote");
    assert.ok(clutch);
    assert.equal(partMatchesQuery(clutch, "pulsar क्लच प्लेट"), true);
    assert.equal(partMatchesQuery(clutch, "क्लच प्लेट pulsar"), true);
  });
});
