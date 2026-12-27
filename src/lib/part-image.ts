import { categories, type Part } from "./catalog.ts";

const CATEGORY_ART: Record<string, string> = {
  chains: "/media/cat-chains.svg",
  brakes: "/media/cat-brakes.svg",
  filters: "/media/cat-filters.svg",
  electrical: "/media/cat-electrical.svg",
  engine: "/media/cat-engine.svg",
  suspension: "/media/cat-suspension.svg",
  body: "/media/cat-body.svg",
};

const DARK_PHOTOS = new Set(["/media/chain.jpg", "/media/brake.jpg", "/media/filter.jpg"]);

/** Catalog cards use a clear category illustration when the stored photo is a dark shared shot. */
export function listingImage(part: Pick<Part, "image" | "category">): string {
  if (part.image && !DARK_PHOTOS.has(part.image)) return part.image;
  return CATEGORY_ART[part.category] ?? categories.find((item) => item.slug === part.category)?.image ?? part.image;
}
