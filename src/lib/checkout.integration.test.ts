import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { PGlite } from "@electric-sql/pglite";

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

async function place(
  pg: PGlite,
  input: { id: string; slug: string; qty: number; stock: number; name: string; cod?: boolean },
) {
  return pg.query<{ code: string; invoice_number: string | null }>(
    `select code, invoice_number from place_shop_order(
      $1, $2, $3, 'cod', 'unpaid', 'Sita', '9779801234567', 'Kalimati chowk', 'valley', null,
      100000, 15000, 101770, 13230, 115000, $4::jsonb,
      $5::text[], $6::int[], $7::int[], $8::text[],
      $9, $10, $11, 'Nepal Auto World', 'Kathmandu, Nepal', '', '83/84'
    )`,
    [
      input.id,
      input.cod === false ? "pending_payment" : "cod_confirmed",
      input.cod === false ? "pending" : "confirmed",
      JSON.stringify([{ slug: input.slug, qty: input.qty }]),
      [input.slug],
      [input.qty],
      [input.stock],
      [input.name],
      input.cod !== false,
      `pay-${input.id}`,
      `inv-${input.id}`,
    ],
  );
}

describe("place_shop_order", () => {
  it("reserves stock, keeps order numbers unique, and writes one COD bill", async () => {
    const pg = await migratedDb();
    await pg.query(
      "insert into inventory (slug, stock, available) values ('pulsar-150-chain-kit', 2, true)",
    );

    const first = await place(pg, {
      id: "ord-a",
      slug: "pulsar-150-chain-kit",
      qty: 1,
      stock: 2,
      name: "Chain kit",
    });
    const second = await place(pg, {
      id: "ord-b",
      slug: "pulsar-150-chain-kit",
      qty: 1,
      stock: 2,
      name: "Chain kit",
    });
    assert.equal(first.rows[0]?.code, "BT-1001");
    assert.equal(second.rows[0]?.code, "BT-1002");
    assert.equal(first.rows[0]?.invoice_number, "PF-BT-1001");

    const stock = await pg.query<{ stock: number }>(
      "select stock from inventory where slug = 'pulsar-150-chain-kit'",
    );
    assert.equal(Number(stock.rows[0]?.stock), 0);

    const invoices = await pg.query<{ n: number }>("select count(*)::int as n from invoices");
    assert.equal(invoices.rows[0]?.n, 2);

    await assert.rejects(
      () =>
        place(pg, {
          id: "ord-c",
          slug: "pulsar-150-chain-kit",
          qty: 1,
          stock: 2,
          name: "Chain kit",
        }),
      /out of stock/i,
    );
    const after = await pg.query<{ stock: number; orders: number; counter: number }>(
      `select
         (select stock from inventory where slug = 'pulsar-150-chain-kit') as stock,
         (select count(*)::int from orders) as orders,
         (select last_number from order_counter where id = 1) as counter`,
    );
    assert.equal(Number(after.rows[0]?.stock), 0);
    assert.equal(Number(after.rows[0]?.orders), 2);
    assert.equal(Number(after.rows[0]?.counter), 1002);
    await pg.close();
  });
});
