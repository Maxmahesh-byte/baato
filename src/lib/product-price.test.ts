import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { parseCatalogueCsv } from "./catalogue-import.ts";
import { sellingPaisaFromCost } from "./product-price.ts";
import { parseProductInput } from "./products.server.ts";

describe("supplier cost markup", () => {
  it("sets the selling price to cost plus 20 percent", () => {
    assert.equal(sellingPaisaFromCost(200000), 240000);
    assert.equal(sellingPaisaFromCost(99900), 119900);
  });

  it("accepts a desk product with a supplier cost", () => {
    const parsed = parseProductInput({
      name: "Pulsar 150 chain kit",
      sku: "NAW-CH-150",
      category: "chains",
      vehicles: "bajaj-pulsar-150",
      description: "Chain and sprockets.",
      stock: 4,
      costRupees: 2000,
    });
    assert.equal(parsed.ok, true);
  });

  it("reads a supplier CSV with cost and vehicle columns", () => {
    const parsed = parseCatalogueCsv(
      "name,sku,category,vehicles,description,stock,cost_npr\nChain kit,NAW-CH-150,chains,bajaj-pulsar-150,Chain kit,3,1500\n",
    );
    assert.equal(parsed.ok, true);
    if (!parsed.ok) return;
    assert.equal(parsed.rows[0]?.costRupees, 1500);
    assert.equal(parsed.rows[0]?.name, "Chain kit");
  });
});
