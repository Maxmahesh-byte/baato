import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { listCatalogue } from "@/lib/catalogue";
import { vehicles } from "@/lib/catalog";
import { useCart } from "@/lib/cart";
import { useMarket, vendorById } from "@/lib/market";
import { towns, usePlace } from "@/lib/nepal";
import { placeOrder } from "@/lib/orders";
import { abs } from "@/lib/site";
import { npr } from "@/lib/utils";

export const Route = createFileRoute("/cart")({
  head: () => ({
    meta: [
      { title: "Dispatch list — BAATO" },
      { name: "description", content: "Review parts before you send them for dispatch across Nepal." },
      { name: "robots", content: "noindex" },
    ],
    links: [{ rel: "canonical", href: abs("/cart") }],
  }),
  loader: () => listCatalogue(),
  component: CartPage,
});

function CartPage() {
  const catalogue = Route.useLoaderData();
  const lines = useCart((s) => s.lines);
  const setQty = useCart((s) => s.setQty);
  const remove = useCart((s) => s.remove);
  const clear = useCart((s) => s.clear);
  const placeSlug = usePlace((s) => s.slug);
  const [phone, setPhone] = useState("");
  const [town, setTown] = useState(placeSlug);
  const [vehicle, setVehicle] = useState(vehicles[0].slug);
  const [orderId, setOrderId] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  const offers = useMarket((s) => s.offers);
  const rows = lines
    .map((l) => {
      const part = catalogue.find((p) => p.slug === l.slug);
      if (!part) return null;
      const offer = offers.find((o) => o.vendorId === l.vendorId && o.slug === l.slug);
      const price = offer?.price ?? part.price;
      return { part, qty: l.qty, vendorId: l.vendorId, price };
    })
    .filter((r): r is NonNullable<typeof r> => !!r);

  const total = rows.reduce((n, r) => n + r.price * r.qty, 0);
  const townName = towns.find((t) => t.slug === town)?.name ?? town;

  return (
    <main className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="font-display text-5xl tracking-wide">Dispatch list</h1>
      <p className="mt-2 text-sm text-muted">Cash on delivery. Placing the list writes an order the desk can see. It does not charge a card.</p>
      {orderId ? (
        <div className="mt-8 rounded-2xl border border-line bg-surface p-6">
          <p className="font-display text-3xl">Order {orderId}</p>
          <p className="mt-2 text-sm text-muted">Status is new. The desk moves it to packed, out, then done.</p>
          <Link to="/parts" search={{}} className="mt-4 inline-block text-copper">
            Back to catalog
          </Link>
        </div>
      ) : rows.length === 0 ? (
        <p className="mt-8 text-muted">
          Empty.{" "}
          <Link to="/parts" search={{}} className="text-copper">
            Open the catalog
          </Link>
        </p>
      ) : (
        <>
          <ul className="mt-8 divide-y divide-line border-y border-line">
            {rows.map(({ part, qty, vendorId, price }) => (
              <li key={`${part.slug}-${vendorId ?? "desk"}`} className="flex gap-4 py-4">
                <img src={part.image} alt="" className="size-20 rounded-xl object-cover" />
                <div className="min-w-0 flex-1">
                  <Link to="/parts/$slug" params={{ slug: part.slug }} className="font-medium hover:text-copper">
                    {part.name}
                  </Link>
                  <p className="text-sm text-muted">
                    {npr(price)}
                    {vendorId ? ` · ${vendorById(vendorId)?.name ?? "Vendor"}` : " · BAATO desk"}
                  </p>
                  <div className="mt-2 flex items-center gap-2">
                    <button
                      type="button"
                      className="size-11 rounded-full border border-line"
                      onClick={() => setQty(part.slug, qty - 1, vendorId)}
                      aria-label="Decrease quantity"
                    >
                      −
                    </button>
                    <span className="w-6 text-center tabular-nums">{qty}</span>
                    <button
                      type="button"
                      className="size-11 rounded-full border border-line"
                      onClick={() => setQty(part.slug, qty + 1, vendorId)}
                      aria-label="Increase quantity"
                    >
                      +
                    </button>
                    <button type="button" className="ml-2 text-sm text-muted" onClick={() => remove(part.slug, vendorId)}>
                      Remove
                    </button>
                  </div>
                </div>
                <p className="tabular-nums">{npr(price * qty)}</p>
              </li>
            ))}
          </ul>
          <form
            className="mt-6 grid gap-3"
            onSubmit={async (e) => {
              e.preventDefault();
              setPending(true);
              setError("");
              const result = await placeOrder({
                data: {
                  phone,
                  town: townName,
                  vehicle: vehicles.find((v) => v.slug === vehicle)?.name ?? vehicle,
                  lines: rows.map((row) => ({
                    sku: row.part.sku,
                    name: row.part.name,
                    qty: row.qty,
                    price: row.price,
                    vendor: row.vendorId ? (vendorById(row.vendorId)?.name ?? "") : "BAATO desk",
                  })),
                },
              });
              setPending(false);
              if ("error" in result) {
                setError(result.error);
                return;
              }
              clear();
              setOrderId(result.id);
            }}
          >
            <label className="grid gap-1 text-sm">
              Phone
              <input required type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className="h-12 rounded-xl border border-line bg-surface px-3" />
            </label>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="grid gap-1 text-sm">
                Town
                <select value={town} onChange={(e) => setTown(e.target.value)} className="h-12 rounded-xl border border-line bg-surface px-3">
                  {towns.map((t) => (
                    <option key={t.slug} value={t.slug}>
                      {t.name} · {t.eta}
                    </option>
                  ))}
                </select>
              </label>
              <label className="grid gap-1 text-sm">
                Vehicle
                <select value={vehicle} onChange={(e) => setVehicle(e.target.value)} className="h-12 rounded-xl border border-line bg-surface px-3">
                  {vehicles.map((v) => (
                    <option key={v.slug} value={v.slug}>
                      {v.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            {error && <p className="text-sm text-copper">{error}</p>}
            <div className="flex items-center justify-between">
              <p className="font-display text-3xl">{npr(total)}</p>
              <button type="submit" disabled={pending} className="h-12 rounded-full bg-copper px-6 text-sm font-medium text-bg disabled:opacity-40">
                {pending ? "Saving…" : "Place for dispatch"}
              </button>
            </div>
          </form>
        </>
      )}
    </main>
  );
}
