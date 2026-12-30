import { CATALOG_PAGE_SIZE, paginate } from "@/lib/catalog-query";

export { CATALOG_PAGE_SIZE, paginate };

function catalogHref(search: Record<string, string | number | undefined>, page?: number) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(search)) {
    if (key === "page" || value == null || value === "") continue;
    params.set(key, String(value));
  }
  if (page && page > 1) params.set("page", String(page));
  const query = params.toString();
  return query ? `/parts?${query}` : "/parts";
}

export function CatalogPager({
  page,
  pages,
  search,
}: {
  page: number;
  pages: number;
  search: Record<string, string | number | undefined>;
}) {
  if (pages <= 1) return null;
  const numbers = Array.from({ length: pages }, (_, index) => index + 1);
  return (
    <nav className="mt-8 flex flex-wrap items-center gap-2" aria-label="Catalog pages">
      {page > 1 ? (
        <a
          href={catalogHref(search, page - 1)}
          className="rounded-full border border-line px-3 py-2 text-sm hover:border-copper"
        >
          Previous
        </a>
      ) : null}
      {numbers.map((number) => (
        <a
          key={number}
          href={catalogHref(search, number)}
          aria-current={number === page ? "page" : undefined}
          className={`rounded-full border px-3 py-2 text-sm ${
            number === page ? "border-copper text-copper" : "border-line text-muted hover:border-copper"
          }`}
        >
          {number}
        </a>
      ))}
      <p className="text-sm text-muted">
        Page {page} of {pages}
      </p>
      {page < pages ? (
        <a
          href={catalogHref(search, page + 1)}
          className="rounded-full border border-line px-3 py-2 text-sm hover:border-copper"
        >
          Next
        </a>
      ) : null}
    </nav>
  );
}
