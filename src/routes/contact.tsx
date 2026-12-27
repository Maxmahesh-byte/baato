import { createFileRoute, getRouteApi, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Honeypot } from "@/components/honeypot";
import { whatsappHref } from "@/lib/checkout";
import { submitInquiry } from "@/lib/orders.functions";
import { abs, SITE } from "@/lib/site";
import { formatWhatsappDisplay, generalWhatsappMessage } from "@/lib/whatsapp";
import { trackDemand } from "@/lib/demand";

const rootRoute = getRouteApi("__root__");

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { title: "Contact Nepal Auto World" },
      {
        name: "description",
        content:
          "WhatsApp, email, or write to Nepal Auto World in Kathmandu about a part, a delivery, or a garage application.",
      },
    ],
    links: [{ rel: "canonical", href: abs("/contact") }],
  }),
  component: Contact,
});

function Contact() {
  const { contactEmail, whatsappE164 } = rootRoute.useLoaderData();
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <main className="mx-auto max-w-3xl px-4 py-12">
      <p className="text-xs uppercase tracking-[0.18em] text-copper">Contact</p>
      <h1 className="mt-2 font-display text-5xl tracking-wide">Contact Nepal Auto World</h1>
      <p className="mt-3 text-muted">
        {SITE.operator}, {SITE.address}. WhatsApp {formatWhatsappDisplay(whatsappE164)}.
        {contactEmail ? ` Email ${contactEmail}.` : ""} For a size question, include the model year
        and a photo of the old part.
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        <a
          href={whatsappHref(whatsappE164, generalWhatsappMessage())}
          className="inline-flex h-12 items-center rounded-full bg-[#128C7E] px-5 text-sm font-semibold text-white"
          onClick={() => trackDemand("wa_click", "general", "whatsapp")}
        >
          WhatsApp {formatWhatsappDisplay(whatsappE164)}
        </a>
        <Link
          to="/quote"
          className="inline-flex h-12 items-center rounded-full border border-line px-5 text-sm font-medium"
        >
          Photo quote
        </Link>
      </div>
      {sent ? (
        <p className="mt-8 rounded-2xl border border-line bg-surface p-6">
          We have your note. We will reply by email.
        </p>
      ) : (
        <form
          className="relative mt-8 grid gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            const form = new FormData(e.currentTarget);
            setBusy(true);
            setError("");
            void submitInquiry({
              data: {
                name: String(form.get("name") ?? ""),
                phone: String(form.get("phone") ?? ""),
                note: String(form.get("note") ?? ""),
                website: String(form.get("website") ?? ""),
              },
            }).then((result) => {
              setBusy(false);
              if (!result.ok) {
                setError(result.error);
                return;
              }
              setSent(true);
            });
          }}
        >
          <Honeypot />
          <label className="grid gap-1 text-sm">
            Name
            <input required name="name" className="h-12 rounded-xl border border-line bg-surface px-3" />
          </label>
          <label className="grid gap-1 text-sm">
            Phone
            <input required name="phone" type="tel" className="h-12 rounded-xl border border-line bg-surface px-3" />
          </label>
          <label className="grid gap-1 text-sm">
            Vehicle and the part you need
            <textarea required name="note" rows={5} className="rounded-xl border border-line bg-surface px-3 py-3" />
          </label>
          {error ? <p className="text-sm text-copper">{error}</p> : null}
          <button type="submit" disabled={busy} className="h-12 rounded-full bg-copper text-sm font-medium text-white disabled:opacity-60">
            {busy ? "Sending…" : "Send"}
          </button>
        </form>
      )}
    </main>
  );
}
