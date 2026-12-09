import { createFileRoute, Link } from "@tanstack/react-router";
import { abs, SITE } from "@/lib/site";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About Nepal Auto World" },
      {
        name: "description",
        content:
          "Nepal Auto World sells motorcycle and car parts by model, delivers across Nepal, and lists partner garages that can fit them.",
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
      <h1 className="mt-2 font-display text-5xl tracking-wide">A parts shop, with garages that can fit them.</h1>
      <div className="mt-6 space-y-4 text-base leading-relaxed text-muted">
        <p>
          {SITE.legal} sells motorcycle and car parts for models that are common in Nepal, including Pulsar, Apache, FZ, Classic 350, Alto, Swift, Scorpio, and Hilux. You choose the vehicle, then the parts listed for it.
        </p>
        <p>
          The parts are quality aftermarket, in two grades. Road Spec is the standard part, in the correct size for the model. Workshop Spec is the harder-wearing line that workshops reorder. We do not sell either grade as a genuine manufacturer part, and we do not put another brand’s logo on the box.
        </p>
        <p>
          Each page names the size that matters. A Pulsar 150 chain kit and an NS200 chain kit are different parts. An Alto K10 oil filter is not an Alto 800 filter. Check that before you order. If the page named your model and the part does not fit, we replace it. If you order a different engine after the page said not to, that return is not covered.
        </p>
        <p>
          Stock is in Kathmandu. In-stock orders for Kathmandu Valley placed before 2pm go out the same day. Pokhara, Butwal, and Biratnagar are usually the next day. Other towns take longer, and the town page says how long. Cash on delivery is available. Delivery is NPR 150 in the Valley, free from NPR 5,000, and NPR 350 outside the Valley, free from NPR 15,000.
        </p>
        <p>
          If you want the part fitted, book a Nepal Auto World Garage in Kathmandu, Pokhara, or Butwal. Labour prices are on the garage page. Parts are charged separately.
        </p>
      </div>
      <p className="mt-8">
        <Link to="/contact" className="text-copper">
          Contact the shop
        </Link>
      </p>
    </main>
  );
}
