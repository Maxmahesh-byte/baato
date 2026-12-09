import { createFileRoute, Link } from "@tanstack/react-router";
import { listGarageIndex } from "@/lib/garage.functions";
import { abs, SITE } from "@/lib/site";

export const Route = createFileRoute("/garages/")({
  loader: () => listGarageIndex(),
  head: () => ({
    meta: [
      { title: `${SITE.garage} — Kathmandu, Pokhara, and Butwal` },
      {
        name: "description",
        content:
          "Book a Nepal Auto World Garage in Kathmandu, Pokhara, or Butwal. Labour prices are listed. Parts are charged separately.",
      },
      { name: "robots", content: "index,follow" },
    ],
    links: [{ rel: "canonical", href: abs("/garages") }],
  }),
  component: Garages,
});

function Garages() {
  const garages = Route.useLoaderData();
  return (
    <main className="mx-auto max-w-6xl px-4 py-12">
      <p className="text-xs uppercase tracking-[0.18em] text-copper">Garages</p>
      <h1 className="mt-2 max-w-2xl font-display text-5xl tracking-wide">Garages that can fit the part.</h1>
      <p className="mt-3 max-w-2xl text-sm text-muted">
        Book a time, ask for the vehicle to be picked up, or leave your number for a call. Labour prices are listed on each garage. Parts are charged separately.
      </p>
      <p className="mt-4">
        <Link to="/garages/join" className="text-sm text-copper">
          Run a workshop? Apply to join
        </Link>
      </p>
      {garages.length === 0 ? (
        <p className="mt-10 text-sm text-muted">No bays are open right now.</p>
      ) : (
        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {garages.map((garage) => (
            <Link
              key={garage.slug}
              to="/garages/$slug"
              params={{ slug: garage.slug }}
              className="rounded-2xl border border-line bg-surface p-5 hover:border-copper"
            >
              <p className="text-xs uppercase tracking-[0.16em] text-muted">{garage.town}</p>
              <h2 className="mt-1 font-display text-3xl tracking-wide">{garage.name}</h2>
              <p className="mt-2 text-sm text-muted">
                {garage.address} · {garage.hours}
              </p>
              <p className="mt-3 text-sm text-muted">{garage.blurb}</p>
            </Link>
          ))}
        </div>
      )}
    </main>
  );
}
