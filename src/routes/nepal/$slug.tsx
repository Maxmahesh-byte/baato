import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useEffect } from "react";
import { JsonLd } from "@/components/json-ld";
import { listGarageIndex } from "@/lib/garage.functions";
import { townBySlug, usePlace } from "@/lib/nepal";
import { seoRobots } from "@/lib/request-host";
import { abs, SITE } from "@/lib/site";

export const Route = createFileRoute("/nepal/$slug")({
  loader: async ({ params }) => {
    const town = townBySlug(params.slug);
    if (!town) throw notFound();
    const garages = await listGarageIndex();
    const garage = town.garage ? garages.find((item) => item.slug === town.garage) : undefined;
    return { town, garage };
  },
  head: ({ loaderData }) => {
    const town = loaderData?.town;
    if (!town) return { meta: [{ title: `Town — ${SITE.name}` }] };
    return {
      meta: [
        { title: `Vehicle parts in ${town.name} | ${SITE.name}` },
        {
          name: "description",
          content: `Parts for ${town.name}. We confirm the delivery time by phone when you order.`,
        },
        { name: "robots", content: seoRobots("index,follow") },
      ],
      links: [{ rel: "canonical", href: abs(`/nepal/${town.slug}`) }],
    };
  },
  notFoundComponent: () => (
    <main className="mx-auto max-w-3xl px-4 py-16">
      <h1 className="font-display text-4xl">That town is not on a lane yet</h1>
      <Link to="/nepal" className="mt-4 inline-block text-copper">
        All lanes
      </Link>
    </main>
  ),
  component: TownPage,
});

function TownPage() {
  const { town, garage } = Route.useLoaderData();
  const setSlug = usePlace((state) => state.setSlug);
  useEffect(() => {
    setSlug(town.slug);
  }, [setSlug, town.slug]);

  return (
    <main className="mx-auto max-w-3xl px-4 py-12">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Service",
          name: `Vehicle parts delivery in ${town.name}`,
          areaServed: { "@type": "City", name: town.name },
          provider: { "@type": "Organization", name: SITE.name },
          description: `Parts for ${town.name}. We confirm the delivery time by phone when you order.`,
        }}
      />
      <p className="text-xs uppercase tracking-[0.18em] text-copper">{town.province}</p>
      <h1 className="mt-2 font-display text-5xl tracking-wide">Parts in {town.name}</h1>
      <p className="mt-3 text-muted">
        We confirm the delivery time by phone when you order. If you are not sure a part fits, ask before you order.
      </p>
      <dl className="mt-8 divide-y divide-line border-y border-line">
        <div className="flex justify-between gap-4 py-3 text-sm">
          <dt className="text-muted">Via</dt>
          <dd>{town.hub}</dd>
        </div>
      </dl>
      <ol className="mt-8 grid gap-3">
        {[
          "The part is picked in Kathmandu",
          town.hub === "Kathmandu" ? "The order leaves from Kathmandu" : `It goes via ${town.hub}`,
          "We confirm the delivery time by phone when you order",
        ].map((step, index) => (
          <li key={step} className="rounded-2xl border border-line bg-surface p-4">
            <span className="text-xs uppercase tracking-[0.16em] text-muted">Step {index + 1}</span>
            <span className="mt-1 block font-display text-2xl tracking-wide">{step}</span>
          </li>
        ))}
      </ol>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link
          to="/parts"
          search={{}}
          className="inline-flex h-12 items-center rounded-full bg-copper px-6 text-sm font-medium text-white"
        >
          Order for {town.name}
        </Link>
        {garage ? (
          <Link
            to="/garages/$slug"
            params={{ slug: garage.slug }}
            className="inline-flex h-12 items-center rounded-full border border-line px-6 text-sm"
          >
            {garage.name}
          </Link>
        ) : null}
      </div>
    </main>
  );
}
