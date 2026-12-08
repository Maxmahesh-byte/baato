import { createServerFn } from "@tanstack/react-start";
import type { Order, OrderLine, OrderStatus } from "@/lib/orders.server";

export type { Order, OrderLine, OrderStatus };

export const listOrders = createServerFn({ method: "GET" }).handler(async () => {
  const { listOrders: list } = await import("./orders.server");
  return list();
});

export const placeOrder = createServerFn({ method: "POST" })
  .inputValidator((input: { phone: string; town: string; vehicle: string; lines: OrderLine[] }) => input)
  .handler(async ({ data }) => {
    const { placeOrder: place } = await import("./orders.server");
    return place(data);
  });

export const setOrderStatus = createServerFn({ method: "POST" })
  .inputValidator((input: { id: string; status: OrderStatus }) => input)
  .handler(async ({ data }) => {
    const { setOrderStatus: setStatus } = await import("./orders.server");
    return setStatus(data.id, data.status);
  });
