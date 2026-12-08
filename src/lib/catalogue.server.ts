import { seedParts, type Part, type Quality } from "@/lib/catalog";
import { getSql } from "@/lib/db";

const CATEGORIES = new Set(["chains", "brakes", "filters", "electrical"]);
const IMAGES: Record<string, string> = {
  chains: "/media/chain.jpg",
  brakes: "/media/brake.jpg",
  filters: "/media/filter.jpg",
  electrical: "/media/filter.jpg",
};

type Row = {
  slug: string;
  sku: string;
  name: string;
  category: string;
  vehicles: string;
  price: number;
  stock: number;
  quality: string;
  image: string;
  lead: string;
  body: string;
  specs: string;
  eta: string;
};

function toPart(row: Row): Part {
  return {
    slug: row.slug,
    sku: row.sku,
    name: row.name,
    category: row.category,
    vehicles: JSON.parse(row.vehicles) as string[],
    price: Number(row.price),
    stock: Number(row.stock),
    quality: row.quality as Quality,
    image: row.image,
    lead: row.lead,
    body: row.body,
    specs: JSON.parse(row.specs) as { label: string; value: string }[],
    eta: row.eta,
  };
}

async function seedIfEmpty() {
  const sql = await getSql();
  const rows = await sql.query<{ n: number }>("select count(*)::int as n from parts");
  if (Number(rows[0]?.n ?? 0) > 0) return;
  for (const part of seedParts) {
    await sql.query(
      `insert into parts (slug, sku, name, category, vehicles, price, stock, quality, image, lead, body, specs, eta)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)`,
      [
        part.slug,
        part.sku,
        part.name,
        part.category,
        JSON.stringify(part.vehicles),
        part.price,
        part.stock,
        part.quality,
        part.image,
        part.lead,
        part.body,
        JSON.stringify(part.specs),
        part.eta,
      ],
    );
  }
}

export async function listParts(): Promise<Part[]> {
  await seedIfEmpty();
  const sql = await getSql();
  const rows = await sql.query<Row>("select * from parts order by category, name");
  return rows.map(toPart);
}

function parseCsv(input: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  const text = input.replace(/^\uFEFF/, "");
  for (let i = 0; i < text.length; i += 1) {
    const c = text[i];
    if (quoted) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          cell += '"';
          i += 1;
        } else quoted = false;
      } else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") {
      row.push(cell);
      cell = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i += 1;
      row.push(cell);
      cell = "";
      if (row.some((value) => value.trim())) rows.push(row);
      row = [];
    } else cell += c;
  }
  if (cell.length || row.length) {
    row.push(cell);
    if (row.some((value) => value.trim())) rows.push(row);
  }
  return rows;
}

function slugify(name: string) {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 72);
}

export async function replaceCatalogue(csv: string): Promise<{ count: number } | { error: string }> {
  const table = parseCsv(csv.trim());
  if (table.length < 2) return { error: "The file needs a header row and at least one part." };
  const header = table[0].map((h) => h.trim().toLowerCase());
  const index = (name: string) => header.indexOf(name);
  for (const required of ["sku", "name", "category", "price_npr"]) {
    if (index(required) < 0) return { error: `Missing column: ${required}` };
  }
  const errors: string[] = [];
  const next: Part[] = [];
  const seen = new Set<string>();
  table.slice(1).forEach((cells, i) => {
    const line = i + 2;
    const get = (name: string) => (index(name) >= 0 ? (cells[index(name)] ?? "").trim() : "");
    const sku = get("sku");
    const name = get("name");
    const category = get("category");
    const price = Number(get("price_npr"));
    if (!sku || !name) {
      errors.push(`Line ${line}: sku and name are required.`);
      return;
    }
    if (!CATEGORIES.has(category)) {
      errors.push(`Line ${line}: category must be chains, brakes, filters, or electrical.`);
      return;
    }
    if (!Number.isFinite(price) || price < 0) {
      errors.push(`Line ${line}: price_npr must be a number.`);
      return;
    }
    if (seen.has(sku)) {
      errors.push(`Line ${line}: duplicate sku ${sku}.`);
      return;
    }
    seen.add(sku);
    const quality = get("quality") === "Workshop Spec" ? "Workshop Spec" : "Road Spec";
    const vehicles = get("vehicle")
      .split("|")
      .map((v) => v.trim())
      .filter(Boolean);
    const lead = get("lead") || name;
    const specs = get("spec")
      .split(";")
      .map((pair) => pair.trim())
      .filter(Boolean)
      .map((pair) => {
        const [label, ...rest] = pair.split("=");
        return { label: label.trim(), value: rest.join("=").trim() };
      })
      .filter((s) => s.label && s.value);
    let slug = slugify(name) || slugify(sku);
    if (next.some((p) => p.slug === slug)) slug = `${slug}-${slugify(sku)}`;
    next.push({
      slug,
      sku,
      name,
      category,
      vehicles,
      price: Math.round(price),
      stock: Math.max(0, Number(get("stock")) || 0),
      quality,
      image: IMAGES[category],
      lead,
      body: get("body") || lead,
      specs,
      eta: get("eta") || "Same day in Kathmandu Valley",
    });
  });
  if (errors.length) return { error: errors.slice(0, 8).join(" ") };
  if (!next.length) return { error: "No parts to import." };
  const sql = await getSql();
  await sql.query("begin");
  try {
    await sql.query("delete from parts");
    for (const part of next) {
      await sql.query(
        `insert into parts (slug, sku, name, category, vehicles, price, stock, quality, image, lead, body, specs, eta)
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)`,
        [
          part.slug,
          part.sku,
          part.name,
          part.category,
          JSON.stringify(part.vehicles),
          part.price,
          part.stock,
          part.quality,
          part.image,
          part.lead,
          part.body,
          JSON.stringify(part.specs),
          part.eta,
        ],
      );
    }
    await sql.query("commit");
  } catch (err) {
    await sql.query("rollback");
    return { error: err instanceof Error ? err.message : "Import failed." };
  }
  return { count: next.length };
}
