import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { paginate } from "@/components/catalog-pager";
import { JsonLd } from "@/components/json-ld";
import { PartCard } from "@/components/part-card";
import { categoryBySlug } from "@/lib/catalog";
import { getStorefrontCatalog } from "@/lib/storefront.functions";
import { breadcrumbNode } from "@/lib/seo";
import { seoRobots } from "@/lib/request-host";
import { abs } from "@/lib/site";

export const Route = createFileRoute("/category/$slug")({
  loader: async ({ params }) => {
    const category = categoryBySlug(params.slug);
    if (!category) throw notFound();
    const catalog = await getStorefrontCatalog();
    const items = catalog.filter((part) => part.category === params.slug);
    return { category, items };
  },
  head: ({ loaderData }) => {
    const c = loaderData?.category;
    if (!c) return { meta: [{ title: "Category — Nepal Auto World" }] };
    return {
      meta: [
        { title: `${c.name} in Nepal — Nepal Auto World` },
        { name: "description", content: c.blurb + " " + c.copy.slice(0, 140) },
        { name: "robots", content: seoRobots("index,follow") },
      ],
      links: [{ rel: "canonical", href: abs(`/category/${c.slug}`) }],
    };
  },
  notFoundComponent: () => (
    <main className="mx-auto max-w-6xl px-4 py-16">
      <h1 className="font-display text-4xl">Unknown category</h1>
    </main>
  ),
  component: CategoryPage,
});

function CategoryPage() {
  const { category, items } = Route.useLoaderData();
  const page = (Route.useSearch() as { page?: string }).page;
  const paged = paginate(items, Number(page) || 1);
  return (
    <main className="mx-auto max-w-6xl px-4 py-10">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            breadcrumbNode([
              { name: "Home", path: "/" },
              { name: "Catalog", path: "/parts" },
              { name: category.name, path: `/category/${category.slug}` },
            ]),
            {
              "@type": "CollectionPage",
              name: category.name,
              description: category.copy,
              url: abs(`/category/${category.slug}`),
            },
          ],
        }}
      />
      <nav className="text-sm text-muted">
        <Link to="/" className="hover:text-fg">
          Home
        </Link>
        <span className="px-2">/</span>
        <Link to="/parts" search={{}} className="hover:text-fg">
          Catalog
        </Link>
        <span className="px-2">/</span>
        <span className="text-fg">{category.name}</span>
      </nav>
      <p className="mt-6 text-xs uppercase tracking-[0.18em] text-copper">Parts</p>
      <h1 className="mt-2 font-display text-5xl tracking-wide">{category.name}</h1>
      <p className="mt-4 max-w-3xl text-base leading-relaxed text-muted">{category.copy}</p>
      {items.length ? (
        <div className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
          {paged.slice.map((p) => (
            <PartCard key={p.slug} part={p} />
          ))}
        </div>
      ) : (
        <p className="mt-8 text-muted">
          No parts are listed in this system yet.{" "}
          <Link to="/quote" className="text-copper">
            Send a photo quote
          </Link>{" "}
          with the vehicle and a picture of the old part.
        </p>
      )}
      {paged.pages > 1 ? (
        <p className="mt-6 text-sm text-muted">
          Page {paged.page} of {paged.pages}.{" "}
          {paged.page < paged.pages ? (
            <Link to="/category/$slug" params={{ slug: category.slug }} search={{ page: String(paged.page + 1) } as never} className="text-copper">
              Next page
            </Link>
          ) : (
            <Link to="/category/$slug" params={{ slug: category.slug }} search={{ page: String(paged.page - 1) } as never} className="text-copper">
              Previous page
            </Link>
          )}
        </p>
      ) : null}
      <p className="mt-8 text-sm">
        <Link to="/parts" search={{ cat: category.slug }} className="text-copper">
          Open this system in the full catalog
        </Link>
      </p>
    </main>
  );
}
