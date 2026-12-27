import { Link, useNavigate } from "@tanstack/react-router";
import { Menu, Search, ShoppingBag, X } from "lucide-react";
import { useState } from "react";
import { BrandMark } from "@/components/brand-mark";
import { categories } from "@/lib/catalog";
import { cartCount, useCart } from "@/lib/cart";
import { SITE } from "@/lib/site";

export function SiteHeader() {
  const lines = useCart((s) => s.lines);
  const count = cartCount(lines);
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setOpen(false);
    void navigate({ to: "/parts", search: { q: q.trim() || undefined, vehicle: undefined, cat: undefined } });
  }

  return (
    <header className="sticky top-0 z-40 bg-navy text-white shadow-sm">
      <div className="mx-auto flex min-h-16 max-w-6xl flex-wrap items-center gap-x-3 gap-y-2 px-4 py-2">
        <Link to="/" className="flex items-center gap-2.5">
          <BrandMark className="size-10 shrink-0" />
          <span className="font-display text-lg leading-none tracking-wide text-white sm:text-xl">
            {SITE.name}
          </span>
        </Link>
        <nav className="ml-2 hidden max-w-full flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-white/75 lg:flex">
          <Link to="/parts" search={{}} className="hover:text-white" activeProps={{ className: "text-white" }}>
            Catalog
          </Link>
          <Link to="/ev-parts" className="hover:text-white">
            EV parts
          </Link>
          <Link to="/guides" className="hover:text-white">
            Guides
          </Link>
          <Link to="/quote" className="hover:text-white">
            Quote
          </Link>
          <Link to="/garages" className="hover:text-white">
            Garages
          </Link>
          <Link to="/nepal" className="hover:text-white">
            Nepal
          </Link>
          <Link to="/about" className="hover:text-white">
            About
          </Link>
          <Link to="/contact" className="hover:text-white">
            Contact
          </Link>
          <Link to="/orders/lookup" search={{ result: undefined }} className="hover:text-white">
            Orders
          </Link>
          <Link to="/faq" className="hover:text-white">
            FAQ
          </Link>
        </nav>
        <form onSubmit={submit} className="ml-auto hidden min-w-0 w-40 flex-1 xl:w-auto xl:max-w-xs lg:block">
          <label className="relative block">
            <span className="sr-only">Search parts</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-navy/50" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Part, OEM no., shocker"
              className="h-10 w-full rounded-full border border-white/10 bg-white pl-9 pr-3 text-sm text-navy outline-none placeholder:text-muted focus:border-copper"
            />
          </label>
        </form>
        <Link
          to="/cart"
          className="relative ml-auto inline-flex h-11 items-center gap-2 rounded-full bg-copper px-3 text-sm text-white md:ml-0"
          aria-label={`Cart, ${count} items`}
        >
          <ShoppingBag className="size-4" />
          <span className="tabular-nums">{count}</span>
        </Link>
        <button
          type="button"
          className="inline-flex size-11 items-center justify-center rounded-full border border-white/20 text-white lg:hidden"
          aria-expanded={open}
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X className="size-4" /> : <Menu className="size-4" />}
        </button>
      </div>
      {open && (
        <div className="border-t border-white/10 bg-navy px-4 py-4 text-white lg:hidden">
          <form onSubmit={submit} className="mb-4">
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search parts"
              className="h-11 w-full rounded-full border border-white/10 bg-white px-4 text-sm text-navy outline-none focus:border-copper"
            />
          </form>
          <div className="grid gap-2 text-base">
            <Link to="/parts" search={{}} onClick={() => setOpen(false)} className="py-2">
              Full catalog
            </Link>
            <Link to="/ev-parts" onClick={() => setOpen(false)} className="py-2">
              EV parts
            </Link>
            <Link to="/guides" onClick={() => setOpen(false)} className="py-2">
              Guides
            </Link>
            <Link to="/quote" onClick={() => setOpen(false)} className="py-2">
              Photo quote
            </Link>
            <Link to="/garages" onClick={() => setOpen(false)} className="py-2">
              Garages
            </Link>
            <Link to="/nepal" onClick={() => setOpen(false)} className="py-2">
              Nepal
            </Link>
            {categories.map((c) => (
              <Link key={c.slug} to="/category/$slug" params={{ slug: c.slug }} onClick={() => setOpen(false)} className="py-2">
                {c.name}
              </Link>
            ))}
            <Link to="/about" onClick={() => setOpen(false)} className="py-2">
              About
            </Link>
            <Link to="/faq" onClick={() => setOpen(false)} className="py-2">
              FAQ
            </Link>
            <Link to="/contact" onClick={() => setOpen(false)} className="py-2">
              Contact
            </Link>
            <Link to="/orders/lookup" search={{ result: undefined }} onClick={() => setOpen(false)} className="py-2">
              Order lookup
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}

export function SiteFooter({
  contactEmail,
  whatsappE164,
}: {
  contactEmail: string;
  whatsappE164: string;
}) {
  return (
    <footer className="mt-20 bg-navy text-white">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:grid-cols-3">
        <div>
          <div className="flex items-center gap-2.5">
            <BrandMark className="size-9 shrink-0" />
            <p className="font-display text-xl tracking-wide">{SITE.name}</p>
          </div>
          <p className="mt-3 max-w-xs text-sm leading-relaxed text-white/70">{SITE.tagline}</p>
        </div>
        <div className="text-sm">
          <p className="text-xs uppercase tracking-[0.18em] text-white/55">Shop</p>
          <p className="mt-3">{SITE.operator}</p>
          <p className="mt-1">{SITE.address}</p>
          {contactEmail ? <p className="mt-1">{contactEmail}</p> : null}
          <p className="mt-1">
            <a href={`https://wa.me/${whatsappE164}`} className="hover:text-amber">
              WhatsApp +{whatsappE164}
            </a>
          </p>
        </div>
        <div className="flex flex-col gap-2 text-sm">
          <Link to="/about" className="hover:text-amber">
            About
          </Link>
          <Link to="/faq" className="hover:text-amber">
            Questions
          </Link>
          <Link to="/privacy" className="hover:text-amber">
            Privacy
          </Link>
          <Link to="/contact" className="hover:text-amber">
            Contact
          </Link>
          <Link to="/quote" className="hover:text-amber">
            Photo quote
          </Link>
          <Link to="/ev-parts" className="hover:text-amber">
            EV parts
          </Link>
          <Link to="/guides" className="hover:text-amber">
            Maintenance guides
          </Link>
          <Link to="/orders/lookup" search={{ result: undefined }} className="hover:text-amber">
            Find an order
          </Link>
          <Link to="/parts" search={{}} className="hover:text-amber">
            All parts
          </Link>
          <Link to="/garages" className="hover:text-amber">
            Garages
          </Link>
          <Link to="/nepal" className="hover:text-amber">
            Delivery by town
          </Link>
        </div>
      </div>
      <p className="border-t border-white/10 px-4 py-4 text-center text-xs text-white/55">
        © {new Date().getFullYear()} {SITE.legal}. Prices in NPR. Check the model on the part page before you order.
      </p>
    </footer>
  );
}
