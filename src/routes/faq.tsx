import { createFileRoute } from "@tanstack/react-router";
import { JsonLd } from "@/components/json-ld";
import { abs } from "@/lib/site";

const faqs = [
  {
    q: "Which vehicles do you cover first?",
    a: "Bajaj Pulsar 150 and NS200, Honda Shine, Suzuki Alto K10, and Hyundai i10 are stocked first, because those are the parts we can supply from Kathmandu. Other models are added when we can name the correct size, not only because a supplier sent a photo.",
  },
  {
    q: "What does same-day mean?",
    a: "An in-stock order placed before 2pm Nepal time is delivered inside Kathmandu Valley the same day. After 2pm it leaves the next morning. Pokhara, Butwal, and Biratnagar are usually the next day. Other districts are two to three days. The part page and the town page say which one applies.",
  },
  {
    q: "Road Spec versus Workshop Spec?",
    a: "Road Spec is a standard aftermarket part in the correct size for the model. Workshop Spec is the harder-wearing line that workshops reorder. Neither is sold as a genuine manufacturer part.",
  },
  {
    q: "What if the part does not fit?",
    a: "If the page named your model and the part does not fit, we replace it. If you ordered a different engine after the page warned you — Alto K10 versus Alto 800, or NS200 versus Pulsar 150 — we do not take that return. Read the size on the page before you order.",
  },
  {
    q: "Do you take cash on delivery?",
    a: "Yes. Cash on delivery is the default inside Kathmandu Valley and is available outside the Valley too. Delivery is NPR 150 in the Valley (free from NPR 5,000) and NPR 350 outside (free from NPR 15,000). eSewa, Khalti, and Fonepay QR appear at checkout when those methods are switched on. COD gets a proforma bill immediately. A tax invoice number is issued when payment is confirmed.",
  },
  {
    q: "Can a garage open an account?",
    a: "You can order from the site without an account. A workshop that wants a regular order or a monthly bill can call after a couple of orders, once we know which parts you use.",
  },
  {
    q: "Where does stock come from?",
    a: "India first, for speed and known compounds, and China for volume lines we have already tested on Nepali roads. Every inbound lot is checked for thread, pitch, or pad shape before it is marked in stock.",
  },
  {
    q: "Do you sell body panels and accessories?",
    a: "Not yet. We stock parts that wear out: chains, brakes, filters, and batteries. We do not sell body panels.",
  },
];

export const Route = createFileRoute("/faq")({
  head: () => ({
    meta: [
      { title: "Questions about parts and delivery — Nepal Auto World" },
      {
        name: "description",
        content:
          "Delivery times, cash on delivery, Road Spec and Workshop Spec, and what we replace if a part does not fit.",
      },
    ],
    links: [{ rel: "canonical", href: abs("/faq") }],
  }),
  component: FaqPage,
});

function FaqPage() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-12">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: faqs.map((f) => ({
            "@type": "Question",
            name: f.q,
            acceptedAnswer: { "@type": "Answer", text: f.a },
          })),
        }}
      />
      <p className="text-xs uppercase tracking-[0.18em] text-copper">FAQ</p>
      <h1 className="mt-2 font-display text-5xl tracking-wide">Questions</h1>
      <p className="mt-3 text-muted">
        For owners and for workshops. If your vehicle is an unusual year, call or send a photo of the old part.
      </p>
      <dl className="mt-8 divide-y divide-line border-y border-line">
        {faqs.map((f) => (
          <div key={f.q} className="py-6">
            <dt className="font-display text-2xl tracking-wide">{f.q}</dt>
            <dd className="mt-2 text-sm leading-relaxed text-muted">{f.a}</dd>
          </div>
        ))}
      </dl>
    </main>
  );
}
