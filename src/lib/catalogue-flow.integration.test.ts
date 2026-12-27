import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { applyCatalogueRows, catalogToCsv, parseCatalogueCsv, previewCatalogueRows } from "./catalogue-import.ts";
import { checkoutPart, listAdminProducts, saveProduct, seedQuoteCatalog } from "./products.server.ts";
import { sellingPaisaFromCost } from "./product-price.ts";
import type { TaggedSql } from "./sql-tag.ts";

function wrap(db: {
  query: (text: string, params?: unknown[]) => Promise<{ rows: unknown[] }>;
}): TaggedSql {
  return (async <T>(strings: TemplateStringsArray, ...values: unknown[]) => {
    let text = strings[0] ?? "";
    for (let i = 0; i < values.length; i += 1) text += `$${i + 1}${strings[i + 1] ?? ""}`;
    const result = await db.query(text, values);
    return result.rows as T[];
  }) as TaggedSql;
}

async function migratedDb(): Promise<PGlite> {
  const pg = new PGlite();
  const dir = new URL("../../migrations/", import.meta.url);
  const files = readdirSync(dir)
    .filter((name) => name.endsWith(".sql"))
    .sort();
  for (const name of files) {
    await pg.exec(readFileSync(new URL(name, dir), "utf8"));
  }
  return pg;
}

describe("quote-only catalog flow", () => {
  it("publishes an unpriced part, exports it, then prices the same URL", async () => {
    const pg = await migratedDb();
    const sql = wrap(pg);
    const created = await saveProduct(sql, {
      name: "Bajaj Pulsar 150 front brake pads",
      sku: "NAW-TEST-PADS-150",
      category: "brakes",
      vehicles: ["bajaj-pulsar-150"],
      description: "Front pads listed for the Pulsar 150.",
      stock: 0,
      available: false,
      quoteOnly: true,
    });
    assert.equal(created.slug, "bajaj-pulsar-150-front-brake-pads-naw-test-pads-150");
    assert.equal(created.quoteOnly, true);
    assert.equal(await checkoutPart(sql, created.slug), null);

    const exported = catalogToCsv(await listAdminProducts(sql));
    assert.match(exported, /NAW-TEST-PADS-150/);
    assert.match(exported, new RegExp(created.slug));

    const priceFile = `sku,cost_npr\nNAW-TEST-PADS-150,1000\n`;
    const parsed = parseCatalogueCsv(priceFile, "prices");
    assert.equal(parsed.ok, true);
    if (!parsed.ok) return;
    const preview = await previewCatalogueRows(sql, parsed.mode, parsed.rows);
    assert.equal(preview.errors.length, 0);
    assert.equal(preview.rows[0]?.action, "update-price");
    const applied = await applyCatalogueRows(sql, parsed.rows, parsed.mode);
    assert.deepEqual(applied.updated, ["NAW-TEST-PADS-150"]);

    const priced = await checkoutPart(sql, created.slug);
    assert.ok(priced);
    assert.equal(priced.slug, created.slug);
    assert.equal(priced.pricePaisa, sellingPaisaFromCost(100000));
    const again = (await listAdminProducts(sql)).find((row) => row.sku === "NAW-TEST-PADS-150");
    assert.equal(again?.description, "Front pads listed for the Pulsar 150.");
    assert.equal(again?.slug, created.slug);
    await pg.close();
  });

  it("does not overwrite a saved price when an unpriced file or a reseed runs", async () => {
    const pg = await migratedDb();
    const sql = wrap(pg);
    await seedQuoteCatalog(sql);
    const first = await sql<{ n: number }>`select count(*)::int as n from products`;
    const priceFile = parseCatalogueCsv("sku,cost_npr\nNAW-CHAIN-PULSAR-150,2000\n", "prices");
    assert.equal(priceFile.ok, true);
    if (!priceFile.ok) return;
    await applyCatalogueRows(sql, priceFile.rows, "prices");
    const priced = await checkoutPart(sql, "bajaj-pulsar-150-chain-quote");
    assert.ok(priced);
    const unpriced = parseCatalogueCsv(
      "sku,name,category,vehicles,description,stock\nNAW-CHAIN-PULSAR-150,Changed name,chains,bajaj-pulsar-150,Changed copy,0\n",
      "unpriced",
    );
    assert.equal(unpriced.ok, true);
    if (!unpriced.ok) return;
    const skipped = await applyCatalogueRows(sql, unpriced.rows, "unpriced");
    assert.deepEqual(skipped.skipped, ["NAW-CHAIN-PULSAR-150"]);
    const after = await checkoutPart(sql, "bajaj-pulsar-150-chain-quote");
    assert.equal(after?.pricePaisa, priced.pricePaisa);
    const row = (await listAdminProducts(sql)).find((item) => item.sku === "NAW-CHAIN-PULSAR-150");
    assert.equal(row?.name.includes("Changed"), false);
    const reseed = await seedQuoteCatalog(sql);
    assert.equal(reseed.inserted, 0);
    const second = await sql<{ n: number }>`select count(*)::int as n from products`;
    assert.equal(second[0]?.n, first[0]?.n);
    const still = await checkoutPart(sql, "bajaj-pulsar-150-chain-quote");
    assert.equal(still?.pricePaisa, priced.pricePaisa);
    await pg.close();
  });

  it("leaves omitted parts untouched and ignores a blank price", async () => {
    const pg = await migratedDb();
    const sql = wrap(pg);
    await saveProduct(sql, {
      name: "Alto oil filter",
      sku: "NAW-TEST-ALTO-OIL",
      category: "filters",
      vehicles: ["suzuki-alto"],
      description: "Oil filter listed for the Alto.",
      stock: 3,
      available: true,
      costRupees: 400,
    });
    await saveProduct(sql, {
      name: "Swift air filter",
      sku: "NAW-TEST-SWIFT-AIR",
      category: "filters",
      vehicles: ["suzuki-swift"],
      description: "Air filter listed for the Swift.",
      stock: 0,
      available: false,
      quoteOnly: true,
    });
    const blank = parseCatalogueCsv("sku,cost_npr\nNAW-TEST-ALTO-OIL,\n", "prices");
    assert.equal(blank.ok, true);
    if (!blank.ok) return;
    await applyCatalogueRows(sql, blank.rows, "prices");
    const alto = await checkoutPart(sql, "alto-oil-filter-naw-test-alto-oil");
    assert.equal(alto?.pricePaisa, sellingPaisaFromCost(40000));
    const swift = (await listAdminProducts(sql)).find((row) => row.sku === "NAW-TEST-SWIFT-AIR");
    assert.equal(swift?.quoteOnly, true);
    await pg.close();
  });
});
