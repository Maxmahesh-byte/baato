import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, Search, ShieldCheck, Wrench } from "lucide-react";
import { useState } from "react";
import { JsonLd } from "@/components/json-ld";
import { PartCard } from "@/components/part-card";
import { categories, parts, vehicles } from "@/lib/catalog";
import { homeJsonLd } from "@/lib/seo";
import { abs } from "@/lib/site";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Nepal Auto World — motorcycle and car parts" },
      {
        name: "description",
        content:
          "Find motorcycle and car parts by vehicle. Quality aftermarket parts, cash on delivery, and partner garages in Kathmandu, Pokhara, and Butwal.",
      },
      { name: "robots", content: "index,follow" },
    ],
    links: [{ rel: "canonical", href: abs("/") }],
  }),
  component: Home,
});

const faqs = [
  {
    q: "Do you deliver the same day?",
    a: "In-stock parts dispatch the same day inside Kathmandu Valley before 14:00. Pokhara, Butwal, and Biratnagar are typically next day. The rest of Nepal is 48–72 hours.",
  },
  {
    q: "How do I know the part fits?",
    a: "Each part page names the model and the size that matters, such as chain pitch, thread, or filter height. If two versions of a model need different parts, they are listed separately.",
  },
  {
    q: "Are these genuine parts?",
    a: "These are quality aftermarket parts. Road Spec is the standard line, in the correct size for the model. Workshop Spec is the harder-wearing line that workshops reorder. We do not sell them as genuine manufacturer parts.",
  },
];

function Home() {
  const navigate = useNavigate();
  const [vehicle, setVehicle] = useState(vehicles[0].slug);
  const featured = parts.slice(0, 4);

  return (
    <main>
      <JsonLd data={homeJsonLd(faqs)} />
      <section className="relative">
        <img
          src="/media/hero.jpg"
          alt="Motorcycles on a Kathmandu road at dusk"
          width={1792}
          height={1008}
          className="h-[70vh] min-h-[480px] w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-bg via-bg/80 to-bg/20" />
        <div className="absolute inset-0 mx-auto flex max-w-6xl flex-col justify-end px-4 pb-12">
          <p className="text-xs uppercase tracking-[0.22em] text-copper">Parts and garages</p>
          <h1 className="mt-3 max-w-xl font-display text-5xl leading-[0.95] tracking-wide sm:text-6xl">
            Find parts for your bike or car.
          </h1>
          <p className="mt-4 max-w-lg text-base text-fg/90">
            Nepal Auto World sells quality aftermarket parts for motorcycles and cars common in Nepal.
            Choose your vehicle, check the size on the page, and pay cash on delivery. In-stock orders
            in Kathmandu Valley placed before 2pm go out the same day. Garages in Kathmandu, Pokhara,
            and Butwal can fit the part.
          </p>
          <form
            className="mt-6 flex max-w-xl flex-col gap-2 sm:flex-row"
            onSubmit={(e) => {
              e.preventDefault();
              void navigate({ to: "/parts", search: { vehicle, q: undefined, cat: undefined } });
            }}
          >
            <label className="sr-only" htmlFor="fit">
              Choose your vehicle
            </label>
            <select
              id="fit"
              value={vehicle}
              onChange={(e) => setVehicle(e.target.value)}
              className="h-12 flex-1 rounded-full border border-line bg-surface px-4 text-sm"
            >
              {vehicles.map((v) => (
                <option key={v.slug} value={v.slug}>
                  {v.name}
                </option>
              ))}
            </select>
            <button
              type="submit"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-copper px-6 text-sm font-medium text-bg"
            >
              Show parts <ArrowRight className="size-4" />
            </button>
          </form>
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-px bg-line px-4 py-px sm:grid-cols-3">
        {[
          {
            icon: Search,
            t: "Find by vehicle",
            d: "Choose your model and see the parts listed for it, with the size written on the page.",
          },
          {
            icon: ShieldCheck,
            t: "Cash on delivery",
            d: "Pay when the part arrives. Valley delivery is NPR 150, and free from NPR 5,000.",
          },
          {
            icon: Wrench,
            t: "Fitting",
            d: "Book a garage in Kathmandu, Pokhara, or Butwal. Labour prices are listed. Parts are extra.",
          },
        ].map((item) => (
          <div key={item.t} className="bg-bg px-2 py-8 sm:px-6">
            <item.icon className="size-5 text-copper" />
            <h2 className="mt-3 font-display text-2xl tracking-wide">{item.t}</h2>
            <p className="mt-2 text-sm text-muted">{item.d}</p>
          </div>
        ))}
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16">
        <div className="flex items-end justify-between gap-4">
          <h2 className="font-display text-4xl tracking-wide">Shop by part</h2>
          <Link to="/parts" search={{}} className="text-sm text-copper">
            All parts
          </Link>
        </div>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {categories.map((c) => (
            <Link
              key={c.slug}
              to="/category/$slug"
              params={{ slug: c.slug }}
              className="group overflow-hidden rounded-2xl border border-line bg-surface"
            >
              <img src={c.image} alt="" className="aspect-[4/3] w-full object-cover" />
              <div className="p-4">
                <h3 className="font-display text-2xl tracking-wide">{c.name}</h3>
                <p className="mt-1 text-sm text-muted">{c.blurb}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4">
        <h2 className="font-display text-4xl tracking-wide">Often ordered</h2>
        <p className="mt-2 max-w-2xl text-sm text-muted">
          Chains, brakes, filters, and batteries for Pulsar, Apache, Shine, Classic 350, Alto, Swift,
          Scorpio, and Hilux.
        </p>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {featured.map((p) => (
            <PartCard key={p.slug} part={p} />
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16">
        <h2 className="font-display text-4xl tracking-wide">Parts by vehicle</h2>
        <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {vehicles.map((v) => (
            <li key={v.slug}>
              <Link
                to="/vehicles/$slug"
                params={{ slug: v.slug }}
                className="flex items-center justify-between rounded-2xl border border-line bg-surface px-4 py-4 hover:border-copper"
              >
                <span>
                  <span className="block text-xs uppercase tracking-[0.16em] text-muted">
                    {v.kind}
                  </span>
                  <span className="font-display text-2xl tracking-wide">{v.name}</span>
                </span>
                <ArrowRight className="size-4 text-copper" />
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="mx-auto grid max-w-6xl gap-4 px-4 pb-4 sm:grid-cols-2">
        <Link to="/garages" className="rounded-2xl border border-line bg-surface p-6 hover:border-copper">
          <p className="text-xs uppercase tracking-[0.18em] text-copper">Garages</p>
          <h2 className="mt-2 font-display text-3xl tracking-wide">Nepal Auto World Garage</h2>
          <p className="mt-2 text-sm text-muted">
            Workshops in Kathmandu, Pokhara, and Butwal. Book a time, a pickup, or a call.
          </p>
        </Link>
        <Link to="/nepal" className="rounded-2xl border border-line bg-surface p-6 hover:border-copper">
          <p className="text-xs uppercase tracking-[0.18em] text-copper">Delivery</p>
          <h2 className="mt-2 font-display text-3xl tracking-wide">Delivery times by town</h2>
          <p className="mt-2 text-sm text-muted">
            Same day in Kathmandu Valley. Next day to Pokhara, Butwal, and Biratnagar. Other towns
            take longer, and the town page says how long.
          </p>
        </Link>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-8">
        <h2 className="font-display text-4xl tracking-wide">Common questions</h2>
        <dl className="mt-6 divide-y divide-line border-y border-line">
          {faqs.map((f) => (
            <div key={f.q} className="grid gap-2 py-5 md:grid-cols-3">
              <dt className="font-medium">{f.q}</dt>
              <dd className="text-sm text-muted md:col-span-2">{f.a}</dd>
            </div>
          ))}
        </dl>
      </section>
    </main>
  );
}
