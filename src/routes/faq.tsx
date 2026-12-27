import { createFileRoute } from "@tanstack/react-router";
import { JsonLd } from "@/components/json-ld";
import { abs } from "@/lib/site";

const faqs = [
  {
    q: "Which vehicles do you cover first?",
    a: "We list parts by model for bikes, cars, and EVs common in Nepal. If your model is not in the catalog yet, send the year and a photo of the old part.",
  },
  {
    q: "When will my order arrive?",
    a: "We confirm the delivery time when you order.",
  },
  {
    q: "Road Spec versus Workshop Spec?",
    a: "Road Spec is a standard aftermarket part in the correct size for the model. Workshop Spec is the harder-wearing line that workshops reorder. Neither is sold as a genuine manufacturer part.",
  },
  {
    q: "What if I am not sure the part fits?",
    a: "Ask before you order. The page names the model and the size. Send the model year and a photo of the old part if you want us to check.",
  },
  {
    q: "Do you take cash on delivery?",
    a: "Yes. Cash on delivery is available in Kathmandu Valley and outside the Valley. Delivery is NPR 150 in the Valley (free from NPR 5,000) and NPR 350 outside (free from NPR 15,000). A proforma bill is ready when the order is placed.",
  },
  {
    q: "Can a garage open an account?",
    a: "You can order from the site without an account. A workshop that wants a regular order can write after a couple of orders, once we know which parts you use.",
  },
  {
    q: "Where does stock come from?",
    a: "A part is listed after we can name the model and the size. If you do not see it yet, ask with a photo.",
  },
  {
    q: "Do you sell body panels and accessories?",
    a: "Not yet. We stock parts that wear out: chains, brakes, filters, and batteries. We do not sell body panels.",
  },
  {
    q: "What does the shop record when I browse?",
    a: "The shop keeps daily counts of searches, part views, vehicle choices, and WhatsApp or email button clicks, so it can see which parts to price. Emails and phone numbers typed into search are removed. A button click is not a received message. Order details stay with the order. See the privacy page.",
  },
];

export const Route = createFileRoute("/faq")({
  head: () => ({
    meta: [
      { title: "Questions about parts and delivery — Nepal Auto World" },
      {
        name: "description",
        content:
          "Cash on delivery, Road Spec and Workshop Spec, and how to ask about fit before you order. Delivery time is confirmed by phone.",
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
