import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { signAdminSession } from "./admin-session.ts";
import {
  adminInvoice,
  deleteGarageAdmin,
  denyAdmin,
  demandCsvAdmin,
  demandReportAdmin,
  importCatalogueAdmin,
  loadAdminPage,
  saveGarageAdmin,
  setApplicationStatusAdmin,
  setBookingStatusAdmin,
  setInquiryStatusAdmin,
  updateFulfillment,
  updateStock,
} from "./admin.server.ts";
import { applyCatalogueRows, parseCatalogueCsv } from "./catalogue-import.ts";
import { defaultServices, kathmanduDate } from "./garages.ts";
import {
  deleteGarageRecord,
  listGarages,
  publicGarage,
  saveApplicationRecord,
  saveBookingRecord,
  saveGarageRecord,
  setBookingStatus,
} from "./garages.server.ts";
import { allowSubmission } from "./spam.ts";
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
  for (const name of ["0002_orders.sql", "0003_fulfillment_inventory.sql", "0004_garages.sql"]) {
    await pg.exec(readFileSync(new URL(`../../migrations/${name}`, import.meta.url), "utf8"));
  }
}

const secret = "desk-test-secret";

describe("admin session on desk handlers", () => {
  it("rejects every new and existing desk handler without a session", async () => {
    const previous = process.env.ADMIN_SECRET;
    process.env.ADMIN_SECRET = secret;
    try {
      const cookie = null;
      const page = await loadAdminPage(cookie);
      assert.equal(page.configured, true);
      assert.equal(page.authed, false);
      assert.equal("orders" in page, false);

      const denied = [
        await updateFulfillment("BT-1001", "dispatched", cookie),
        await updateStock({ slug: "pulsar-150-front-pads", stock: 1, available: true }, cookie),
        await adminInvoice("BT-1001", cookie),
        await saveGarageAdmin({ slug: "x" }, cookie),
        await deleteGarageAdmin("koteshwor", cookie),
        await setBookingStatusAdmin("GB-1", "done", cookie),
        await setApplicationStatusAdmin("GA-1", "accepted", cookie),
        await setInquiryStatusAdmin("note-1", "read", cookie),
        await importCatalogueAdmin("sku,stock\nBT-CH-150-428,4\n", cookie),
        await demandReportAdmin(30, cookie),
        await demandCsvAdmin(30, cookie),
      ];
      for (const result of denied) {
        assert.equal(result.ok, false);
        if (!result.ok) assert.match(result.error, /Sign in to the desk first/);
      }
      assert.equal(denyAdmin(signAdminSession(secret), process.env), null);
      assert.match(denyAdmin("tampered.token", process.env)?.error ?? "", /Sign in/);
    } finally {
      if (previous === undefined) delete process.env.ADMIN_SECRET;
      else process.env.ADMIN_SECRET = previous;
    }
  });
});

describe("garages, bookings, applications, and stock import", () => {
  it("seeds placeholder bays and lets the desk edit and remove them", async () => {
    const pg = new PGlite();
    await migrate(pg);
    const sql = wrap(pg);
    const seeded = await listGarages(sql);
    assert.deepEqual(
      seeded.map((garage) => garage.slug).sort(),
      ["butwal", "koteshwor", "pokhara"],
    );
    for (const garage of seeded) {
      assert.equal(garage.placeholder, true);
      assert.equal(garage.services[0]?.price, defaultServices[0]?.price);
    }

    const saved = await saveGarageRecord(sql, {
      creating: false,
      slug: "koteshwor",
      name: "Nepal Auto World Garage Koteshwor",
      town: "Kathmandu",
      address: "Koteshwor chowk",
      phone: "9801234567",
      whatsapp: "",
      hours: "08:00-19:00",
      blurb: "Real bay number.",
      active: true,
      placeholder: false,
      services: [{ id: "service", name: "Periodic service", price: 1800, detail: "Oil and a written card." }],
    });
    assert.equal(saved.ok, true);
    if (!saved.ok) return;
    assert.equal(saved.garage.phone, "9779801234567");
    assert.equal(saved.garage.placeholder, false);
    assert.equal(saved.garage.services[0]?.price, 1800);

    const created = await saveGarageRecord(sql, {
      creating: true,
      slug: "hetauda",
      name: "Nepal Auto World Garage Hetauda",
      town: "Hetauda",
      address: "Main road",
      phone: "9811111111",
      whatsapp: "9811111111",
      hours: "09:00-17:00",
      blurb: "",
      active: true,
      placeholder: true,
      services: defaultServices,
    });
    assert.equal(created.ok, true);
    const removed = await deleteGarageRecord(sql, "hetauda");
    assert.equal(removed.ok, true);
    const gone = await publicGarage(sql, "hetauda");
    assert.equal(gone, null);
  });

  it("saves bookings and applications and refuses a second hold on the same window", async () => {
    const pg = new PGlite();
    await migrate(pg);
    const sql = wrap(pg);
    const day = kathmanduDate(1);
    const booking = {
      garageSlug: "pokhara",
      kind: "slot",
      serviceId: "brake",
      day,
      slot: "11:00–13:00",
      name: "Ramesh",
      phone: "9800001111",
      note: "",
      price: 1,
    };
    const first = await saveBookingRecord(sql, booking, "203.0.113.5");
    assert.equal(first.ok, true);
    if (!first.ok) return;
    assert.match(first.id, /^GB-/);
    const stored = await pg.query<{ labour_npr: number; phone: string }>(
      "select labour_npr, phone from garage_bookings where id = $1",
      [first.id],
    );
    assert.equal(Number(stored.rows[0].labour_npr), 800);
    assert.equal(stored.rows[0].phone, "9779800001111");

    const clash = await saveBookingRecord(sql, { ...booking, name: "Sita", phone: "9800002222" }, "203.0.113.6");
    assert.equal(clash.ok, false);
    if (!clash.ok) assert.match(clash.error, /already held/);

    const spam = await saveBookingRecord(
      sql,
      { ...booking, slot: "14:00–16:00", website: "https://spam.test" },
      "203.0.113.7",
    );
    assert.equal(spam.ok, false);
    const count = await pg.query<{ n: number }>("select count(*)::int as n from garage_bookings");
    assert.equal(Number(count.rows[0].n), 1);

    const blocked = await deleteGarageRecord(sql, "pokhara");
    assert.equal(blocked.ok, false);

    await setBookingStatus(sql, first.id, "cancelled");
    const again = await saveBookingRecord(sql, booking, "203.0.113.8");
    assert.equal(again.ok, true);

    const hidden = await publicGarage(sql, "missing");
    assert.equal(hidden, null);
    const open = await publicGarage(sql, "pokhara");
    assert.ok(open);
    assert.equal(open.services.some((service) => service.id === "brake"), true);

    const application = await saveApplicationRecord(
      sql,
      {
        shopName: "Chipledhunga Works",
        city: "Pokhara",
        contactName: "Mina",
        phone: "9812345678",
        note: "Two bays.",
        steps: ["card", "parts", "card-out", "hours", "phone", "sign", "tech"],
      },
      "203.0.113.9",
    );
    assert.equal(application.ok, true);
    if (!application.ok) return;
    assert.match(application.id, /^GA-/);

    const incomplete = await saveApplicationRecord(
      sql,
      {
        shopName: "Half Shop",
        city: "Butwal",
        contactName: "Hari",
        phone: "9800003333",
        note: "",
        steps: ["card"],
      },
      "203.0.113.10",
    );
    assert.equal(incomplete.ok, false);
  });

  it("rate-limits a bucket and imports stock without trusting a CSV price", async () => {
    const pg = new PGlite();
    await migrate(pg);
    const sql = wrap(pg);
    assert.equal(await allowSubmission(sql, "booking:test", 2, 60), true);
    assert.equal(await allowSubmission(sql, "booking:test", 2, 60), true);
    assert.equal(await allowSubmission(sql, "booking:test", 2, 60), false);

    const parsed = parseCatalogueCsv("sku,name,price_npr,stock\nBT-CH-150-428,Chain,1,7\nNO-SUCH,Nope,9,3\n");
    assert.equal(parsed.ok, true);
    if (!parsed.ok) return;
    assert.equal(parsed.ignoredPrice, true);
    const applied = await applyCatalogueRows(sql, parsed.rows);
    assert.deepEqual(applied.updated, ["BT-CH-150-428"]);
    assert.deepEqual(applied.skipped, ["NO-SUCH"]);
    const stock = await pg.query<{ stock: number }>(
      "select stock from inventory where slug = 'pulsar-150-chain-kit'",
    );
    assert.equal(Number(stock.rows[0].stock), 7);

    const bad = parseCatalogueCsv("sku,price_npr\nBT-CH-150-428,10\n");
    assert.equal(bad.ok, false);
  });
});
