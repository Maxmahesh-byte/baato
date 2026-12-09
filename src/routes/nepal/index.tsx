import { createFileRoute, Link } from "@tanstack/react-router";
import { towns, usePlace } from "@/lib/nepal";
import { abs, SITE } from "@/lib/site";

export const Route = createFileRoute("/nepal/")({
  head: () => ({
    meta: [
      { title: `Parts delivery across Nepal — ${SITE.name}` },
      {
        name: "description",
        content:
          "Delivery times for Nepal Auto World parts. Same day in Kathmandu Valley. Next day to Pokhara, Butwal, and Biratnagar. Other towns take longer.",
      },
      { name: "robots", content: "index,follow" },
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
        Orders leave from Kathmandu. The time depends on the town. Same day in the Valley for in-stock orders placed before 2pm. Next day to the main highway towns. Farther places take longer, and each town page says how long.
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
                    <span className="mt-1 block text-sm text-muted">
                      {town.eta} · {town.hub}
                    </span>
                  </Link>
                </li>
              ))}
          </ul>
        </section>
      ))}
    </main>
  );
}
