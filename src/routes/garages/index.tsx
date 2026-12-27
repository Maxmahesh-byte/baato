import { createFileRoute, Link } from "@tanstack/react-router";
import { Phone } from "lucide-react";
import { BayPhoto } from "@/components/bay-photo";
import { listGarageIndex } from "@/lib/garage.functions";
import { garagePhoto, HERO_BAY } from "@/lib/garage-photos";
import { brandSteps, formatNepalPhone, telHref } from "@/lib/garages";
import { seoRobots } from "@/lib/request-host";
import { abs, SITE } from "@/lib/site";
import { npr } from "@/lib/utils";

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
      { name: "robots", content: seoRobots("index,follow") },
    ],
    links: [{ rel: "canonical", href: abs("/garages") }],
  }),
  component: Garages,
});

function Garages() {
  const garages = Route.useLoaderData();
  return (
    <main>
      <section className="bg-navy text-white">
        <div className="mx-auto grid max-w-6xl items-center gap-8 px-4 py-10 lg:grid-cols-[1.1fr_0.9fr]">
          <div>
            <p className="text-xs uppercase tracking-[0.18em] text-amber">Garages</p>
            <h1 className="mt-2 max-w-2xl font-display text-5xl tracking-wide">
              Garages that can fit the part.
            </h1>
            <p className="mt-3 max-w-2xl text-sm text-white/75">
              Book a time, ask for the vehicle to be picked up, or leave your number for a call.
              Labour prices are listed on each garage. Parts are charged separately.
            </p>
          </div>
          <div className="overflow-hidden rounded-2xl border border-white/10 shadow-sm">
            <BayPhoto photo={HERO_BAY} />
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-12">
        {garages.length === 0 ? (
          <p className="text-sm text-muted">No bays are open right now.</p>
        ) : (
          <div className="grid gap-5 md:grid-cols-3">
            {garages.map((garage) => (
              <article
                key={garage.slug}
                className="overflow-hidden rounded-2xl border border-line bg-surface shadow-sm"
              >
                <div className="flex items-center gap-2 bg-navy px-4 py-3 text-white">
                  <span className="h-8 w-1.5 rounded-full bg-copper" />
                  <p className="font-display text-lg tracking-wide">Nepal Auto World Garage</p>
                </div>
                <BayPhoto photo={garagePhoto(garage.slug)} />
                <div className="p-5">
                  <p className="inline-flex rounded-full bg-amber px-2.5 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-navy">
                    {garage.town}
                  </p>
                  <h2 className="mt-3 font-display text-3xl tracking-wide">
                    <Link to="/garages/$slug" params={{ slug: garage.slug }} className="hover:text-copper">
                      {garage.name}
                    </Link>
                  </h2>
                  <p className="mt-2 text-sm text-muted">
                    {garage.address} · {garage.hours}
                  </p>
                  <p className="mt-3 text-sm text-muted">{garage.blurb}</p>
                  <p className="mt-3 text-sm font-medium text-navy">
                    Labour from {npr(garage.labourFrom)}. Parts are billed separately.
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <Link
                      to="/garages/$slug"
                      params={{ slug: garage.slug }}
                      className="inline-flex h-11 items-center rounded-full bg-copper px-4 text-sm font-semibold text-white"
                    >
                      Book a time
                    </Link>
                    <a
                      href={telHref(garage.phone)}
                      className="inline-flex h-11 items-center gap-2 rounded-full border border-line px-4 text-sm font-medium text-navy"
                    >
                      <Phone className="size-4" />
                      Call {formatNepalPhone(garage.phone)}
                    </a>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="bg-copper text-white">
        <div className="mx-auto max-w-6xl px-4 py-12">
          <p className="text-xs uppercase tracking-[0.18em] text-amber">Workshops</p>
          <h2 className="mt-2 max-w-3xl font-display text-4xl tracking-wide sm:text-5xl">
            Own a garage? Join the Nepal Auto World network
          </h2>
          <p className="mt-3 max-w-2xl text-sm text-white/85">
            If you already run a workshop, you can apply to use the {SITE.garage} name. Labour
            prices stay as listed, parts come from this shop, and the customer leaves with a written
            job.
          </p>
          <ol className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {brandSteps.map((step, index) => (
              <li key={step.id} className="rounded-2xl bg-white/10 p-4">
                <p className="text-xs uppercase tracking-[0.16em] text-amber">Step {index + 1}</p>
                <p className="mt-1 font-display text-2xl tracking-wide">{step.title}</p>
                <p className="mt-1 text-sm text-white/80">{step.detail}</p>
              </li>
            ))}
          </ol>
          <Link
            to="/garages/join"
            className="mt-8 inline-flex h-12 items-center rounded-full bg-white px-6 text-sm font-semibold text-copper"
          >
            Apply to join
          </Link>
        </div>
      </section>
    </main>
  );
}
