import { createFileRoute, Link } from "@tanstack/react-router";
import { towns, usePlace } from "@/lib/nepal";
import { seoRobots } from "@/lib/request-host";
import { abs, SITE } from "@/lib/site";

export const Route = createFileRoute("/nepal/")({
  head: () => ({
    meta: [
      { title: `Parts delivery across Nepal — ${SITE.name}` },
      {
        name: "description",
        content:
          "Nepal Auto World delivers parts to towns across Nepal. We confirm the delivery time by phone when you order.",
      },
      { name: "robots", content: seoRobots("index,follow") },
    ],
    links: [{ rel: "canonical", href: abs("/nepal") }],
  }),
  component: NepalIndex,
});

function NepalIndex() {
  const setSlug = usePlace((state) => state.setSlug);
  const provinces = [...new Set(towns.map((town) => town.province))];
  return (
    <main className="mx-auto max-w-6xl px-4 py-12">
      <p className="text-xs uppercase tracking-[0.18em] text-copper">All Nepal</p>
      <h1 className="mt-2 max-w-3xl font-display text-5xl tracking-wide">Delivery across Nepal.</h1>
      <p className="mt-3 max-w-2xl text-sm text-muted">
        Orders leave from Kathmandu. We confirm the delivery time by phone when you order.
      </p>
      {provinces.map((province) => (
        <section key={province} className="mt-10">
          <h2 className="font-display text-3xl tracking-wide">{province}</h2>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {towns
              .filter((town) => town.province === province)
              .map((town) => (
                <li key={town.slug}>
                  <Link
                    to="/nepal/$slug"
                    params={{ slug: town.slug }}
                    onClick={() => setSlug(town.slug)}
                    className="block rounded-2xl border border-line bg-surface p-4 hover:border-copper"
                  >
                    <span className="font-display text-2xl tracking-wide">{town.name}</span>
                    <span className="mt-1 block text-sm text-muted">Via {town.hub}</span>
                  </Link>
                </li>
              ))}
          </ul>
        </section>
      ))}
    </main>
  );
}
