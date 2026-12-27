import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Honeypot } from "@/components/honeypot";
import { submitApplication } from "@/lib/garage.functions";
import { brandSteps } from "@/lib/garages";
import { seoRobots } from "@/lib/request-host";
import { abs, SITE } from "@/lib/site";

export const Route = createFileRoute("/garages/join")({
  head: () => ({
    meta: [
      { title: `Apply to become a ${SITE.garage}` },
      {
        name: "description",
        content:
          "Workshops can apply to use the Nepal Auto World Garage name: listed labour prices, named parts, a written job, posted hours, one phone number, and the sign.",
      },
      { name: "robots", content: seoRobots("index,follow") },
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
    <main>
      <section className="bg-navy px-4 py-10 text-white">
        <div className="mx-auto max-w-3xl">
          <p className="text-xs uppercase tracking-[0.18em] text-amber">Workshops</p>
          <h1 className="mt-2 font-display text-5xl tracking-wide">Own a garage? Join the Nepal Auto World network</h1>
          <p className="mt-3 text-sm leading-relaxed text-white/75">
            If you already run a workshop, you can apply to use the {SITE.garage} name. Labour prices stay as listed, parts come from this shop, and the customer leaves with a written job. Tick each point when it is true, then send your details. We will call you.
          </p>
        </div>
      </section>
      <div className="mx-auto max-w-3xl px-4 py-12">
      <ol className="grid gap-3">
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
                `We have application ${result.id} for ${result.shopName}. We will call ${phone.trim()}.`,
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
            className="h-12 rounded-full bg-copper text-sm font-medium text-white disabled:opacity-40"
          >
            {busy ? "Sending…" : ready ? "Send the application" : "Tick every point first"}
          </button>
        </form>
      )}
      <p className="mt-6 text-sm">
        <Link to="/garages" className="text-copper">
          See bays already on the brand
        </Link>
      </p>
      </div>
    </main>
  );
}
