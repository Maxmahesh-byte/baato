import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  cacheControlFor,
  isPrivateStorePath,
  isWorkersDevHost,
  testRobotsTxt,
} from "./cloudflare-http.ts";

describe("Cloudflare test-host SEO and cache headers", () => {
  it("treats workers.dev hosts as test deployments", () => {
    assert.equal(isWorkersDevHost("nepal-auto-world.example.workers.dev"), true);
    assert.equal(isWorkersDevHost("nepal-auto-world.example.workers.dev:443"), true);
    assert.equal(isWorkersDevHost("nepalautoworld.com"), false);
    assert.equal(isWorkersDevHost("www.nepalautoworld.com"), false);
    assert.equal(isWorkersDevHost("localhost:8787"), false);
  });

  it("keeps customer, cart, checkout, desk, and API responses out of the public cache", () => {
    for (const path of ["/admin", "/admin/", "/cart", "/orders/BT-1001", "/orders/lookup", "/api/payments/esewa"]) {
      assert.equal(isPrivateStorePath(path), true, path);
      assert.equal(cacheControlFor(path, "GET"), "private, no-store", path);
    }
    assert.equal(cacheControlFor("/parts", "POST"), "private, no-store");
    assert.match(cacheControlFor("/parts", "GET"), /^public,/);
    assert.match(cacheControlFor("/", "GET"), /^public,/);
  });

  it("asks crawlers to leave a workers.dev test host alone", () => {
    const robots = testRobotsTxt();
    assert.match(robots, /Disallow: \//);
    assert.equal(robots.includes("Sitemap:"), false);
    assert.equal(robots.includes("nepalautoworld.com"), false);
  });
});
