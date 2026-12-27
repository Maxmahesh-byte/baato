import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  cacheControlFor,
  isNeonDatabaseUrl,
  isPrivateStorePath,
  isWorkersDevHost,
  rewriteTestHostRobots,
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
    assert.equal(cacheControlFor("/parts", "GET"), "public, max-age=0, s-maxage=15");
    assert.equal(cacheControlFor("/", "GET"), "public, max-age=0, s-maxage=15");
  });

  it("rewrites indexable robots meta on a test host and recognizes Neon URLs", () => {
    const html = '<meta name="robots" content="index,follow"/>';
    assert.equal(rewriteTestHostRobots(html), '<meta name="robots" content="noindex,nofollow"/>');
    assert.equal(
      isNeonDatabaseUrl("postgresql://u:p@ep-cool-darkness-123456-pooler.ap-southeast-1.aws.neon.tech/neondb?sslmode=require"),
      true,
    );
    assert.equal(isNeonDatabaseUrl("postgresql://baato:baato@127.0.0.1:5432/baato"), false);
  });

  it("asks crawlers to leave a workers.dev test host alone", () => {
    const robots = testRobotsTxt();
    assert.match(robots, /Disallow: \//);
    assert.equal(robots.includes("Sitemap:"), false);
    assert.equal(robots.includes("nepalautoworld.com"), false);
  });
});
