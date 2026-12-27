import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";
import { categories, parts, vehicles } from "./catalog.ts";
import { quoteCatalog } from "./quote-catalog.ts";
import { shippingBlurb } from "./checkout.ts";
import { brandSteps, defaultServices } from "./garages.ts";
import { towns } from "./nepal.ts";
import { partTypes } from "./part-types.ts";
import { SITE } from "./site.ts";

/** Phrases the shop must not show to customers. */
const FORBIDDEN = [/same day/i, /same-day/i, /2pm/i, /next day/i, /replaced/i, /5900000/, /desk@nepalautoworld\.com/];

const COPY_FILES = [
  "src/lib/catalog.ts",
  "src/lib/catalog-nepal.ts",
  "src/lib/catalog-nepal-more.ts",
  "src/lib/quote-catalog.ts",
  "src/lib/part-content.ts",
  "src/lib/nepal.ts",
  "src/lib/part-types.ts",
  "src/lib/site.ts",
  "src/lib/guides.ts",
  "src/lib/part-search.ts",
  "src/lib/whatsapp.ts",
  "src/lib/checkout.ts",
  "src/lib/garages.ts",
  "src/lib/og/site.json",
  "src/lib/invoice-pdf.server.ts",
  "src/lib/invoice-view.ts",
];

function walk(value: unknown, found: string[]) {
  if (typeof value === "string") found.push(value);
  else if (Array.isArray(value)) for (const item of value) walk(item, found);
  else if (value && typeof value === "object") {
    for (const item of Object.values(value)) {
      if (typeof item !== "function") walk(item, found);
    }
  }
}

function filesUnder(dir: string): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) out.push(...filesUnder(path));
    else if (/\.(tsx|ts)$/.test(name)) out.push(path);
  }
  return out;
}

function hitsIn(text: string, where: string): string[] {
  const hits: string[] = [];
  const lines = text.split("\n");
  lines.forEach((line, index) => {
    if (FORBIDDEN.some((pattern) => pattern.test(line))) {
      hits.push(`${where}:${index + 1}: ${line.trim().slice(0, 160)}`);
    }
  });
  return hits;
}

describe("customer-facing copy", () => {
  it("does not promise a delivery time or a replacement", () => {
    const strings: string[] = [];
    walk(
      {
        site: { name: SITE.name, legal: SITE.legal, tagline: SITE.tagline, description: SITE.description },
        categories,
        vehicles,
        parts,
        quoteCatalog,
        towns,
        partTypes,
        brandSteps,
        defaultServices,
        shipping: [shippingBlurb("valley"), shippingBlurb("outside")],
      },
      strings,
    );
    const hits = strings.flatMap((text, index) =>
      FORBIDDEN.some((pattern) => pattern.test(text)) ? [`data[${index}]: ${text.slice(0, 160)}`] : [],
    );

    const root = new URL("../..", import.meta.url).pathname;
    for (const file of COPY_FILES) hits.push(...hitsIn(readFileSync(join(root, file), "utf8"), file));
    for (const file of [...filesUnder(join(root, "src/routes")), ...filesUnder(join(root, "src/components"))]) {
      hits.push(...hitsIn(readFileSync(file, "utf8"), file));
    }

    assert.deepEqual(hits, []);
  });
});
