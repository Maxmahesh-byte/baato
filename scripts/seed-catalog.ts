import { getSql } from "../src/lib/db.ts";
import { seedQuoteCatalog } from "../src/lib/products.server.ts";

const sql = await getSql();
const result = await seedQuoteCatalog(sql);
console.log(
  `[seed] inserted ${result.inserted} quote-only listings; kept ${result.kept} existing rows unchanged.`,
);
