import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { findPart } from "./checkout.ts";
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
});
