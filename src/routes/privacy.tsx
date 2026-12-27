import { createFileRoute, Link } from "@tanstack/react-router";
import { abs, SITE } from "@/lib/site";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: "Privacy — Nepal Auto World" },
      {
        name: "description",
        content:
          "How Nepal Auto World uses order details and anonymous demand counts for searches, part views, and quote clicks.",
      },
    ],
    links: [{ rel: "canonical", href: abs("/privacy") }],
  }),
  component: PrivacyPage,
});

function PrivacyPage() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-12">
      <p className="text-xs uppercase tracking-[0.18em] text-copper">Privacy</p>
      <h1 className="mt-2 font-display text-5xl tracking-wide">What the shop keeps</h1>
      <div className="mt-6 space-y-4 text-base leading-relaxed text-muted">
        <p>
          {SITE.name} keeps the name, mobile number, and delivery address you enter at checkout so
          the order can be packed and delivered. A contact note keeps the name, mobile number, and
          message you send. Those records are for the shop desk.
        </p>
        <p>
          The shop also keeps daily demand counts. These counts help decide which parts to price and
          stock first. They include search words, how many catalog results a search returned, part
          page views, vehicle filter choices, WhatsApp and email button clicks, photo-quote button
          clicks, items added to the dispatch list, completed orders, and a simple traffic source
          such as Google or a direct visit.
        </p>
        <p>
          A WhatsApp or email click only means the button was opened. It is not a message the shop
          has received, and it is not a sale. A completed order is counted from the order record.
        </p>
        <p>
          Emails and phone numbers typed into search are removed before a search word is stored.
          Demand counts do not keep names, mobile numbers, emails, or delivery addresses. Desk visits
          and obvious automated traffic are left out. Daily counts are kept for 90 days.
        </p>
        <p>
          Questions about an order or a note can go through the{" "}
          <Link to="/contact" className="text-copper">
            contact page
          </Link>
          .
        </p>
      </div>
    </main>
  );
}
