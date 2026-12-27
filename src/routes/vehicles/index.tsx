import { createFileRoute, Link } from "@tanstack/react-router";
import { vehicles } from "@/lib/catalog";
import { seoRobots } from "@/lib/request-host";
import { abs } from "@/lib/site";

export const Route = createFileRoute("/vehicles/")({
  head: () => ({
    meta: [
      { title: "Parts by vehicle — Nepal Auto World" },
      {
        name: "description",
        content:
          "Browse motorcycle, car, and EV models common in Nepal, then open the parts page for that vehicle.",
      },
      { name: "robots", content: seoRobots("index,follow") },
    ],
    links: [{ rel: "canonical", href: abs("/vehicles") }],
  }),
  component: VehiclesIndex,
});

function VehiclesIndex() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-10">
      <p className="text-xs uppercase tracking-[0.18em] text-copper">Vehicles</p>
      <h1 className="mt-2 font-display text-5xl tracking-wide">Parts by vehicle</h1>
      <p className="mt-3 max-w-2xl text-muted">
        Choose a model to see the notes for that vehicle. If a part is not listed yet, send a photo
        quote.
      </p>
      <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {vehicles.map((vehicle) => (
          <li key={vehicle.slug}>
            <Link
              to="/vehicles/$slug"
              params={{ slug: vehicle.slug }}
              className="flex items-center gap-3 overflow-hidden rounded-2xl border border-line bg-surface hover:border-copper"
            >
              <img
                src={vehicle.image}
                alt=""
                width={160}
                height={120}
                className="h-20 w-24 object-cover"
              />
              <span className="pr-4">
                <span className="block text-xs uppercase tracking-[0.16em] text-muted">
                  {vehicle.ev ? "EV" : vehicle.kind}
                </span>
                <span className="font-display text-2xl tracking-wide">{vehicle.name}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
