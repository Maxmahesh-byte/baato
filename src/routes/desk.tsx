import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { listCatalogue, replaceCatalogue } from "@/lib/catalogue";
import { listOrders, setOrderStatus, type OrderStatus } from "@/lib/orders";
import { abs } from "@/lib/site";
import { npr } from "@/lib/utils";

export const Route = createFileRoute("/desk")({
  loader: async () => {
    const [parts, orders] = await Promise.all([listCatalogue(), listOrders()]);
    return { parts, orders };
  },
  head: () => ({
    meta: [
      { title: "Catalogue desk — BAATO" },
      { name: "robots", content: "noindex,nofollow" },
    ],
    links: [{ rel: "canonical", href: abs("/desk") }],
  }),
  component: Desk,
});

const TEMPLATE = `sku,name,category,vehicle,price_npr,stock,quality,lead,spec
BT-CH-150-428,Pulsar 150 sealed chain kit,chains,bajaj-pulsar-150,2850,42,Workshop Spec,428 pitch kit with sprockets,Pitch=428; Links=128
`;

function Desk() {
  const { parts: current, orders } = Route.useLoaderData();
  const router = useRouter();
  const [csv, setCsv] = useState(TEMPLATE);
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);

  return (
    <main className="mx-auto max-w-3xl px-4 py-12">
      <p className="text-xs uppercase tracking-[0.18em] text-copper">Catalogue</p>
      <h1 className="mt-2 font-display text-5xl tracking-wide">Replace the list. Do not edit it.</h1>
      <p className="mt-3 text-sm text-muted">
        {current.length} parts are in the database now. A supplier CSV replaces all of them. Columns: sku, name, category, price_npr. Optional: vehicle (slugs separated by |), stock, quality, lead, body, eta, spec (Label=value; Label=value). Category is chains, brakes, filters, or electrical.
      </p>
      <form
        className="mt-6 grid gap-3"
        onSubmit={async (e) => {
          e.preventDefault();
          setPending(true);
          setMessage("");
          const result = await replaceCatalogue({ data: csv });
          setPending(false);
          if ("error" in result) {
            setMessage(result.error);
            return;
          }
          setMessage(`${result.count} parts are now the catalogue.`);
          await router.invalidate();
        }}
      >
        <textarea
          value={csv}
          onChange={(e) => setCsv(e.target.value)}
          rows={14}
          spellCheck={false}
          className="w-full rounded-2xl border border-line bg-surface p-4 font-mono text-sm"
        />
        <label className="text-sm text-muted">
          Or choose a .csv file
          <input
            type="file"
            accept=".csv,text/csv"
            className="mt-1 block w-full text-sm"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              setCsv(await file.text());
            }}
          />
        </label>
        <button type="submit" disabled={pending} className="h-12 rounded-full bg-copper text-sm font-medium text-bg disabled:opacity-40">
          {pending ? "Replacing…" : "Replace catalogue"}
        </button>
      </form>
      {message && <p className="mt-4 text-sm">{message}</p>}
      <ul className="mt-8 divide-y divide-line border-y border-line text-sm">
        {current.map((part) => (
          <li key={part.sku} className="flex justify-between gap-4 py-2">
            <span>{part.name}</span>
            <span className="text-muted">{part.sku}</span>
          </li>
        ))}
      </ul>
      <h2 className="mt-14 font-display text-4xl tracking-wide">Orders</h2>
      <p className="mt-2 text-sm text-muted">A placed dispatch list shows up here. Move it when the box actually moves.</p>
      {orders.length === 0 ? (
        <p className="mt-4 text-sm text-muted">No orders yet.</p>
      ) : (
        <ul className="mt-4 grid gap-3">
          {orders.map((order) => (
            <li key={order.id} className="rounded-2xl border border-line bg-surface p-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="font-display text-2xl tracking-wide">{order.id}</p>
                <p className="text-sm text-muted">{order.createdAt} UTC</p>
              </div>
              <p className="mt-1 text-sm">
                {order.phone} · {order.town} · {order.vehicle}
              </p>
              <ul className="mt-2 text-sm text-muted">
                {order.lines.map((line) => (
                  <li key={`${order.id}-${line.sku}`}>
                    {line.qty} × {line.name} · {npr(line.price)} · {line.vendor || "BAATO desk"}
                  </li>
                ))}
              </ul>
              <p className="mt-2 tabular-nums">{npr(order.total)}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {(["new", "packed", "out", "done"] as OrderStatus[]).map((status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={async () => {
                      await setOrderStatus({ data: { id: order.id, status } });
                      await router.invalidate();
                    }}
                    className={`h-10 rounded-full border px-3 text-sm ${order.status === status ? "border-copper text-copper" : "border-line text-muted"}`}
                  >
                    {status}
                  </button>
                ))}
              </div>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
