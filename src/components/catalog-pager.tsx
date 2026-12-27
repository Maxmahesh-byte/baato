import { Link } from "@tanstack/react-router";

export const CATALOG_PAGE_SIZE = 24;

export function paginate<T>(items: T[], page: number, size = CATALOG_PAGE_SIZE) {
  const pages = Math.max(1, Math.ceil(items.length / size));
  const current = Math.min(Math.max(1, page), pages);
  const start = (current - 1) * size;
  return { page: current, pages, slice: items.slice(start, start + size), total: items.length };
}

export function CatalogPager({
  page,
  pages,
  search,
}: {
  page: number;
  pages: number;
  search: Record<string, string | undefined>;
}) {
  if (pages <= 1) return null;
  return (
    <nav className="mt-8 flex flex-wrap items-center gap-2" aria-label="Catalog pages">
      {page > 1 ? (
        <Link
          to="/parts"
          search={{ ...search, page: String(page - 1) }}
          className="rounded-full border border-line px-3 py-2 text-sm hover:border-copper"
        >
          Previous
        </Link>
      ) : null}
      <p className="text-sm text-muted">
        Page {page} of {pages}
      </p>
      {page < pages ? (
        <Link
          to="/parts"
          search={{ ...search, page: String(page + 1) }}
          className="rounded-full border border-line px-3 py-2 text-sm hover:border-copper"
        >
          Next
        </Link>
      ) : null}
    </nav>
  );
}
