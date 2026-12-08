import { getSql } from "@/lib/db";

export type OrderStatus = "new" | "packed" | "out" | "done";

export type OrderLine = {
  sku: string;
  name: string;
  qty: number;
  price: number;
  vendor: string;
};

export type Order = {
  id: string;
  phone: string;
  town: string;
  vehicle: string;
  status: OrderStatus;
  total: number;
  createdAt: string;
  lines: OrderLine[];
};

const STATUSES = new Set<OrderStatus>(["new", "packed", "out", "done"]);

export async function listOrders(): Promise<Order[]> {
  const sql = await getSql();
  const orders = await sql.query<{
    id: string;
    phone: string;
    town: string;
    vehicle: string;
    status: OrderStatus;
    total: number;
    created_at: string;
  }>(
    `select id, phone, town, vehicle, status, total,
            to_char(created_at at time zone 'UTC', 'YYYY-MM-DD HH24:MI') as created_at
     from orders order by created_at desc limit 50`,
  );
  if (!orders.length) return [];
  const lines = await sql.query<{
    order_id: string;
    sku: string;
    name: string;
    qty: number;
    price: number;
    vendor: string;
  }>("select order_id, sku, name, qty, price, vendor from order_lines");
  return orders.map((order) => ({
    id: order.id,
    phone: order.phone,
    town: order.town,
    vehicle: order.vehicle,
    status: order.status,
    total: Number(order.total),
    createdAt: order.created_at,
    lines: lines
      .filter((line) => line.order_id === order.id)
      .map((line) => ({
        sku: line.sku,
        name: line.name,
        qty: Number(line.qty),
        price: Number(line.price),
        vendor: line.vendor,
      })),
  }));
}

export async function placeOrder(input: {
  phone: string;
  town: string;
  vehicle: string;
  lines: OrderLine[];
}): Promise<{ id: string } | { error: string }> {
  const phone = input.phone.replace(/[^\d+]/g, "");
  if (phone.replace(/\D/g, "").length < 8) return { error: "Enter a phone number the desk can call." };
  const town = input.town.trim();
  const vehicle = input.vehicle.trim();
  if (!town || !vehicle) return { error: "Town and vehicle are required." };
  if (!input.lines.length) return { error: "The list is empty." };
  for (const line of input.lines) {
    if (!line.sku || !line.name || line.qty < 1 || line.qty > 99 || line.price < 0) {
      return { error: "A line on this list is not a real part." };
    }
  }
  const id = `B${Date.now().toString(36).toUpperCase()}`;
  const total = input.lines.reduce((sum, line) => sum + line.price * line.qty, 0);
  const sql = await getSql();
  await sql.query("begin");
  try {
    await sql.query(
      "insert into orders (id, phone, town, vehicle, status, total) values ($1,$2,$3,$4,'new',$5)",
      [id, phone, town, vehicle, total],
    );
    for (let i = 0; i < input.lines.length; i += 1) {
      const line = input.lines[i];
      await sql.query(
        "insert into order_lines (id, order_id, sku, name, qty, price, vendor) values ($1,$2,$3,$4,$5,$6,$7)",
        [`${id}-${i}`, id, line.sku, line.name, line.qty, line.price, line.vendor || ""],
      );
    }
    await sql.query("commit");
  } catch (err) {
    await sql.query("rollback");
    return { error: err instanceof Error ? err.message : "The order was not saved." };
  }
  return { id };
}

export async function setOrderStatus(id: string, status: OrderStatus): Promise<{ ok: true } | { error: string }> {
  if (!STATUSES.has(status)) return { error: "Unknown status." };
  const sql = await getSql();
  const rows = await sql.query<{ id: string }>("update orders set status = $2 where id = $1 returning id", [
    id,
    status,
  ]);
  if (!rows.length) return { error: "That order is not on the desk." };
  return { ok: true };
}
