import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  classifyReferrer,
  looksLikeBot,
  parseDemandPayload,
  parseDemandRange,
  sanitizeDemandEvent,
  scrubSearchTerm,
} from "./analytics.ts";

describe("demand sanitizing", () => {
  it("strips emails and phone numbers from search terms", () => {
    assert.equal(scrubSearchTerm("pulsar chain 9849044030"), "pulsar chain");
    assert.equal(scrubSearchTerm("alto pads buyer@example.com"), "alto pads");
    assert.equal(scrubSearchTerm("  Brake   Pads Alto "), "brake pads alto");
  });

  it("drops junk events and keeps a zero-result search", () => {
    assert.equal(sanitizeDemandEvent({ kind: "search", dim: "a" }), null);
    assert.equal(sanitizeDemandEvent({ kind: "hack", dim: "pulsar" }), null);
    const search = sanitizeDemandEvent({ kind: "search", dim: "unknown gasket", extra: "0" });
    assert.deepEqual(search, {
      kind: "search",
      dim: "unknown gasket",
      extra: "0",
      metric: 0,
    });
    const part = sanitizeDemandEvent({ kind: "part_view", dim: "bajaj-pulsar-150-chain-quote" });
    assert.equal(part?.dim, "bajaj-pulsar-150-chain-quote");
  });

  it("caps a payload and ignores extra events", () => {
    const events = parseDemandPayload({
      events: Array.from({ length: 20 }, (_, i) => ({
        kind: "part_view",
        dim: `part-${i}`,
      })),
    });
    assert.equal(events.length, 12);
  });

  it("classifies referrers without storing the full URL", () => {
    assert.equal(classifyReferrer("", "nepalautoworld.com"), "direct");
    assert.equal(classifyReferrer("https://www.google.com/search?q=pulsar", "nepalautoworld.com"), "google");
    assert.equal(classifyReferrer("https://nepalautoworld.com/parts", "nepalautoworld.com"), "internal");
    assert.equal(classifyReferrer("https://m.facebook.com/", "nepalautoworld.com"), "facebook");
  });

  it("treats crawlers as bots and keeps a normal phone browser", () => {
    assert.equal(looksLikeBot("Mozilla/5.0 (compatible; Googlebot/2.1)"), true);
    assert.equal(looksLikeBot(""), true);
    assert.equal(
      looksLikeBot(
        "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/120.0.0.0 Mobile Safari/537.36",
      ),
      false,
    );
    assert.equal(parseDemandRange(7), 7);
    assert.equal(parseDemandRange(12), 30);
  });
});
