function listingHref(pathname: string, page: number) {
  return page > 1 ? `${pathname}?page=${page}` : pathname;
}

export function ListingPager({
  page,
  pages,
  to,
  params,
}: {
  page: number;
  pages: number;
  to: "/category/$slug" | "/vehicles/$slug" | "/parts/$slug";
  params: { slug: string };
}) {
  if (pages <= 1) return null;
  const pathname = to.replace("$slug", params.slug);
  const numbers = Array.from({ length: pages }, (_, index) => index + 1);
  return (
    <nav className="mt-6 flex flex-wrap items-center gap-2" aria-label="Listing pages">
      {page > 1 ? (
        <a
          href={listingHref(pathname, page - 1)}
          className="rounded-full border border-line px-3 py-2 text-sm hover:border-copper"
        >
          Previous
        </a>
      ) : null}
      {numbers.map((number) => (
        <a
          key={number}
          href={listingHref(pathname, number)}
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
          href={listingHref(pathname, page + 1)}
          className="rounded-full border border-line px-3 py-2 text-sm hover:border-copper"
        >
          Next
        </a>
      ) : null}
    </nav>
  );
}
