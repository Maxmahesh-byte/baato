import { createFileRoute, Link } from "@tanstack/react-router";
import { abs, SITE } from "@/lib/site";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About Nepal Auto World" },
      {
        name: "description",
        content:
          "Nepal Auto World sells motorcycle, car, and EV parts by model and delivers across Nepal. Garages can apply to join.",
      },
    ],
    links: [{ rel: "canonical", href: abs("/about") }],
  }),
  component: About,
});

function About() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-12">
      <p className="text-xs uppercase tracking-[0.18em] text-copper">About</p>
      <h1 className="mt-2 font-display text-5xl tracking-wide">A parts shop for bikes, cars, and EVs.</h1>
      <div className="mt-6 space-y-4 text-base leading-relaxed text-muted">
        <p>
          {SITE.name} is operated by {SITE.operator}, {SITE.address}. Registration no. {SITE.registration}. The shop sells motorcycle and car parts for models that are common in Nepal. You choose the vehicle, then the parts listed for it.
        </p>
        <p>
          The parts are quality aftermarket, in two grades. Road Spec is the standard part, in the correct size for the model. Workshop Spec is the harder-wearing line that workshops reorder. We do not sell either grade as a genuine manufacturer part, and we do not put another brand’s logo on the box.
        </p>
        <p>
          Each page names the size that matters. A Pulsar 150 chain kit and an NS200 chain kit are different parts. An Alto K10 oil filter is not an Alto 800 filter. If you are not sure a part fits, ask before you order.
        </p>
        <p>
          Stock is in Kathmandu. We confirm the delivery time by phone when you order. Cash on delivery is available. Delivery is NPR 150 in the Valley, free from NPR 5,000, and NPR 350 outside the Valley, free from NPR 15,000.
        </p>
        <p>
          Garages can apply to join. A bay is listed only after it is accepted. Labour prices are on the garage page. Parts are charged separately.
        </p>
      </div>
      <p className="mt-8">
        <Link to="/contact" className="text-copper">
          Contact the shop
        </Link>
        {" · "}
        <Link to="/privacy" className="text-copper">
          Privacy
        </Link>
      </p>
    </main>
  );
}
