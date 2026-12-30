import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { CheckoutForm } from "@/components/checkout-form";
import { isQuoteOnly, type Part } from "@/lib/catalog";
import { capQty } from "@/lib/checkout";
import { getStorefrontPartsBySlugs } from "@/lib/storefront.functions";
import { useCart } from "@/lib/cart";
import { sellableStock, withSellableStock } from "@/lib/inventory";
import { formatNprFromPaisa } from "@/lib/money";
import { getPublicStock, getShopConfig } from "@/lib/orders.functions";
import { abs } from "@/lib/site";

export const Route = createFileRoute("/cart")({
  loader: async () => ({
    config: await getShopConfig(),
    stock: await getPublicStock(),
  }),
  head: () => ({
    meta: [
      { title: "Your order — Nepal Auto World" },
      {
        name: "description",
        content: "Review the parts, the delivery area, and payment before you place the order.",
      },
      { name: "robots", content: "noindex" },
    ],
    links: [{ rel: "canonical", href: abs("/cart") }],
  }),
  component: CartPage,
});

function CartPage() {
  const { config, stock } = Route.useLoaderData();
  const lines = useCart((s) => s.lines);
  const setQty = useCart((s) => s.setQty);
  const remove = useCart((s) => s.remove);
  const clear = useCart((s) => s.clear);
  const [parts, setParts] = useState<Part[]>([]);
  const slugKey = lines.map((line) => line.slug).join(",");

  useEffect(() => {
    const slugs = slugKey ? slugKey.split(",") : [];
    if (!slugs.length) {
      setParts([]);
      return;
    }
    let cancelled = false;
    void getStorefrontPartsBySlugs({ data: slugs }).then((rows) => {
      if (!cancelled) setParts(rows);
    });
    return () => {
      cancelled = true;
    };
  }, [slugKey]);

  const partBySlug = (slug: string) => parts.find((part) => part.slug === slug);

  useEffect(() => {
    for (const line of lines) {
      const row = stock[line.slug];
      const available = row
        ? sellableStock(row.stock, row.available)
        : (partBySlug(line.slug)?.stock ?? 0);
      if (line.qty > available) setQty(line.slug, capQty(line.qty, available), available);
    }
  }, [lines, setQty, stock, parts]);

  const rows = lines
    .map((line) => {
      const part = partBySlug(line.slug);
      if (!part || isQuoteOnly(part)) return null;
      return { part: withSellableStock(part, stock[part.slug]), qty: line.qty };
    })
    .filter((row): row is NonNullable<typeof row> => !!row);

  return (
    <main className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="font-display text-5xl tracking-wide">Your order</h1>
      <p className="mt-2 text-sm text-muted">
        Cash on delivery is available. eSewa, Khalti, and Fonepay appear here when they are switched
        on. The price is set when you place the order.
      </p>
      {lines.length > 0 && parts.length === 0 ? (
        <p className="mt-8 text-muted">Loading your dispatch list…</p>
      ) : rows.length === 0 ? (
        <p className="mt-8 text-muted">
          Nothing here yet.{" "}
          <Link to="/parts" search={{}} className="text-copper">
            Browse parts
          </Link>
        </p>
      ) : (
        <>
          <ul className="mt-8 divide-y divide-line border-y border-line">
            {rows.map(({ part, qty }) => (
              <li
                key={part.slug}
                className="grid grid-cols-[5rem_minmax(0,1fr)] gap-x-3 gap-y-2 py-4"
              >
                <img src={part.image} alt="" className="size-20 rounded-xl object-cover" />
                <div className="min-w-0">
                  <Link
                    to="/parts/$slug"
                    params={{ slug: part.slug }}
                    className="font-medium hover:text-copper"
                  >
                    {part.name}
                  </Link>
                  <p className="text-sm text-muted">{formatNprFromPaisa(part.price * 100)}</p>
                  <p className="text-xs text-muted">{part.stock} in stock</p>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      className="size-11 rounded-full border border-line"
                      onClick={() => setQty(part.slug, qty - 1, part.stock)}
                      aria-label="Decrease quantity"
                    >
                      −
                    </button>
                    <span className="w-6 text-center tabular-nums">{qty}</span>
                    <button
                      type="button"
                      className="size-11 rounded-full border border-line"
                      onClick={() => setQty(part.slug, qty + 1, part.stock)}
                      aria-label="Increase quantity"
                      disabled={qty >= part.stock}
                    >
                      +
                    </button>
                    <button
                      type="button"
                      className="ml-1 text-sm text-muted"
                      onClick={() => remove(part.slug)}
                    >
                      Remove
                    </button>
                  </div>
                </div>
                <p className="col-start-2 text-right tabular-nums">
                  {formatNprFromPaisa(part.price * qty * 100)}
                </p>
              </li>
            ))}
          </ul>
          <CheckoutForm
            config={config}
            lines={rows.map((row) => ({ slug: row.part.slug, qty: row.qty }))}
            onPlaced={clear}
          />
        </>
      )}
    </main>
  );
}
