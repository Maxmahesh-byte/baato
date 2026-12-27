import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { demandReportCsv, loadDemandReport, recordDemandEvents } from "./analytics.server.ts";
import { kathmanduDate } from "./garages.ts";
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

async function migrate(pg: PGlite) {
  for (const name of ["0002_orders.sql", "0009_demand_analytics.sql"]) {
    await pg.exec(readFileSync(new URL(`../../migrations/${name}`, import.meta.url), "utf8"));
  }
}

describe("demand aggregation", () => {
  it("adds daily counts, hides personal search text, and builds an admin CSV", async () => {
    const pg = new PGlite();
    await migrate(pg);
    const sql = wrap(pg);
    const day = kathmanduDate(0);

    await recordDemandEvents(
      sql,
      [
        { kind: "search", dim: "pulsar chain", extra: "3", metric: 3 },
        { kind: "search", dim: "pulsar chain", extra: "3", metric: 3 },
        { kind: "search", dim: "missing gasket", extra: "0", metric: 0 },
        { kind: "part_view", dim: "bajaj-pulsar-150-chain-quote" },
        { kind: "vehicle", dim: "bajaj-pulsar-150" },
        { kind: "wa_click", dim: "bajaj-pulsar-150-chain-quote", extra: "whatsapp" },
        { kind: "email_click", dim: "bajaj-pulsar-150-chain-quote", extra: "email" },
        { kind: "quote_request", dim: "bajaj-pulsar-150", extra: "whatsapp" },
        { kind: "cart_add", dim: "pulsar-150-front-pads" },
        { kind: "traffic", dim: "google" },
      ],
      day,
    );

    await pg.query(
      `insert into inquiries (id, name, phone, note) values ('n1', 'Sita', '9779801234567', 'Need pads')`,
    );
    await pg.query(
      `insert into orders (
        id, code, status, payment_method, payment_status, customer_name, phone, address, zone,
        subtotal_paisa, shipping_paisa, taxable_paisa, vat_paisa, total_paisa, lines
      ) values (
        'ord-1', 'BT-1001', 'cod_confirmed', 'cod', 'unpaid', 'Sita', '9779801234567', 'Kalimati',
        'valley', 136000, 15000, 133628, 17372, 151000,
        '[{"slug":"pulsar-150-front-pads","sku":"BT-BR-150-F","name":"Pads","qty":2,"unitPaisa":68000,"fitment":"Pulsar"}]'::jsonb
      )`,
    );

    const report = await loadDemandReport(sql as never, 7);
    assert.equal(report.searches[0]?.dim, "pulsar chain");
    assert.equal(report.searches[0]?.n, 2);
    assert.equal(report.zeroSearches[0]?.dim, "missing gasket");
    assert.equal(report.partViews[0]?.dim, "bajaj-pulsar-150-chain-quote");
    assert.equal(report.whatsappClicks[0]?.n, 1);
    assert.equal(report.quoteRequests[0]?.extra, "whatsapp");
    assert.equal(report.orders, 1);
    assert.equal(report.revenuePaisa, 151000);
    assert.equal(report.inquiries, 1);
    assert.equal(report.orderedParts[0]?.n, 2);

    const csv = demandReportCsv(report);
    assert.match(csv, /Nepal Auto World demand report/);
    assert.match(csv, /zero_result_searches/);
    assert.match(csv, /missing gasket/);
    assert.equal(csv.includes("9779801234567"), false);
    assert.equal(csv.includes("Sita"), false);
    await pg.close();
  });

  it("keeps the demand migration additive", () => {
    const sql = readFileSync(new URL("../../migrations/0009_demand_analytics.sql", import.meta.url), "utf8");
    assert.match(sql, /create table if not exists demand_daily/);
    assert.equal(/drop table/i.test(sql), false);
    assert.equal(/alter table orders/i.test(sql), false);
    assert.equal(/alter table products/i.test(sql), false);
  });
});
