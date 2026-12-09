import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Honeypot } from "@/components/honeypot";
import { submitApplication } from "@/lib/garage.functions";
import { brandSteps } from "@/lib/garages";
import { abs, SITE } from "@/lib/site";

export const Route = createFileRoute("/garages/join")({
  head: () => ({
    meta: [
      { title: `Turn a workshop into a ${SITE.garage}` },
      {
        name: "description",
        content:
          "The path from an independent Nepali workshop to a Nepal Auto World Garage: labour card, named parts, job card, hours, one number, the sign, one trained tech.",
      },
      { name: "robots", content: "index,follow" },
    ],
    links: [{ rel: "canonical", href: abs("/garages/join") }],
  }),
  component: Join,
});

function Join() {
  const [shop, setShop] = useState("");
  const [city, setCity] = useState("");
  const [contact, setContact] = useState("");
  const [phone, setPhone] = useState("");
  const [note, setNote] = useState("");
  const [done, setDone] = useState<string[]>([]);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const ready = done.length === brandSteps.length && shop.trim().length > 1 && city.trim().length > 1;

  function flip(id: string) {
    setDone((current) => (current.includes(id) ? current.filter((step) => step !== id) : [...current, id]));
  }

  return (
    <main className="mx-auto max-w-3xl px-4 py-12">
      <p className="text-xs uppercase tracking-[0.18em] text-copper">From workshop to brand</p>
      <h1 className="mt-2 font-display text-5xl tracking-wide">Same bay. A name people can trust.</h1>
      <p className="mt-3 text-sm leading-relaxed text-muted">
        An independent garage already has the tools. What it does not have is one price, one parts source, and a job card the customer can read. {SITE.garage} is that layer. Tick the standard. When every line is true, the shop can carry the sign.
      </p>
      <ol className="mt-8 grid gap-3">
        {brandSteps.map((step, index) => {
          const on = done.includes(step.id);
          return (
            <li key={step.id}>
              <label className="flex cursor-pointer gap-4 rounded-2xl border border-line bg-surface p-4">
                <input
                  type="checkbox"
                  className="mt-1 size-5 accent-copper"
                  checked={on}
                  onChange={() => flip(step.id)}
                />
                <span>
                  <span className="text-xs uppercase tracking-[0.16em] text-muted">Step {index + 1}</span>
                  <span className="mt-1 block font-display text-2xl tracking-wide">{step.title}</span>
                  <span className="mt-1 block text-sm text-muted">{step.detail}</span>
                </span>
              </label>
            </li>
          );
        })}
      </ol>
      <p className="mt-4 text-sm text-muted">
        {done.length} of {brandSteps.length} standards in place.
      </p>
      {message ? (
        <p className="mt-6 rounded-2xl border border-line bg-surface p-4 text-sm">{message}</p>
      ) : (
        <form
          className="relative mt-6 grid gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            const form = new FormData(event.currentTarget);
            setBusy(true);
            setError("");
            void submitApplication({
              data: {
                shopName: shop,
                city,
                contactName: contact,
                phone,
                note,
                steps: done,
                website: String(form.get("website") ?? ""),
              },
            }).then((result) => {
              setBusy(false);
              if (!result.ok) {
                setError(result.error);
                return;
              }
              setMessage(
                `${result.id} is with the desk for ${result.shopName}. We will call ${phone.trim()} after a look at the bay.`,
              );
            });
          }}
        >
          <Honeypot />
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="grid gap-1 text-sm">
              Workshop name
              <input
                required
                value={shop}
                onChange={(event) => setShop(event.target.value)}
                className="h-12 rounded-xl border border-line bg-surface px-3"
              />
            </label>
            <label className="grid gap-1 text-sm">
              City
              <input
                required
                value={city}
                onChange={(event) => setCity(event.target.value)}
                className="h-12 rounded-xl border border-line bg-surface px-3"
              />
            </label>
            <label className="grid gap-1 text-sm">
              Contact name
              <input
                required
                value={contact}
                onChange={(event) => setContact(event.target.value)}
                className="h-12 rounded-xl border border-line bg-surface px-3"
              />
            </label>
            <label className="grid gap-1 text-sm">
              Phone
              <input
                required
                type="tel"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                placeholder="98XXXXXXXX"
                className="h-12 rounded-xl border border-line bg-surface px-3"
              />
            </label>
          </div>
          <label className="grid gap-1 text-sm">
            Note
            <textarea
              value={note}
              onChange={(event) => setNote(event.target.value)}
              rows={3}
              className="rounded-xl border border-line bg-surface px-3 py-2"
            />
          </label>
          {error ? <p className="text-sm text-copper">{error}</p> : null}
          <button
            type="submit"
            disabled={!ready || busy}
            className="h-12 rounded-full bg-copper text-sm font-medium text-bg disabled:opacity-40"
          >
            {busy ? "Sending…" : ready ? `Request the ${SITE.garage} sign` : "Finish the standard first"}
          </button>
        </form>
      )}
      <p className="mt-6 text-sm">
        <Link to="/garages" className="text-copper">
          See bays already on the brand
        </Link>
      </p>
    </main>
  );
}
