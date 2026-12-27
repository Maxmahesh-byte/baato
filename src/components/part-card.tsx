import { Link } from "@tanstack/react-router";
import { isQuoteOnly, type Part } from "@/lib/catalog";
import { vehicleName } from "@/lib/catalog";
import { listingImage } from "@/lib/part-image";
import { npr } from "@/lib/utils";

export function PartCard({ part }: { part: Part }) {
  const quoteOnly = isQuoteOnly(part);
  const image = listingImage(part);
  return (
    <article className="group flex h-full min-w-0 flex-col overflow-hidden rounded-xl border border-line bg-surface shadow-sm">
      <Link to="/parts/$slug" params={{ slug: part.slug }} className="block min-w-0 bg-[#F4F6F8]">
        <img
          src={image}
          alt={part.name}
          width={320}
          height={240}
          className="aspect-[4/3] h-28 w-full max-w-full object-contain p-2 sm:h-36"
        />
      </Link>
      <div className="flex flex-1 flex-col gap-1.5 p-3">
        <p className="text-[10px] uppercase tracking-[0.14em] text-copper">{part.quality}</p>
        <h3 className="font-display text-lg leading-tight tracking-wide sm:text-xl">
          <Link to="/parts/$slug" params={{ slug: part.slug }} className="hover:text-copper">
            {part.name}
          </Link>
        </h3>
        <p className="line-clamp-2 text-xs leading-relaxed text-muted sm:text-sm">{part.lead}</p>
        <p className="line-clamp-1 text-xs text-muted">{part.vehicles.map(vehicleName).join(" · ")}</p>
        <div className="mt-auto flex items-end justify-between gap-2 pt-2">
          {quoteOnly ? (
            <p className="text-sm font-medium text-navy">Price on request</p>
          ) : (
            <p className="text-base tabular-nums">{npr(part.price)}</p>
          )}
          {quoteOnly ? null : (
            <p
              className={`shrink-0 rounded-full px-2 py-1 text-[10px] font-medium ${
                part.stock > 0 ? "bg-amber/30 text-navy" : "bg-bg text-muted"
              }`}
            >
              {part.stock > 0 ? `${part.stock} in stock` : "Enquire"}
            </p>
          )}
        </div>
      </div>
    </article>
  );
}
