import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { JsonLd } from "@/components/json-ld";
import { guideBySlug } from "@/lib/guides";
import { breadcrumbNode } from "@/lib/seo";
import { seoRobots } from "@/lib/request-host";
import { abs } from "@/lib/site";

export const Route = createFileRoute("/guides/$slug")({
  loader: ({ params }) => {
    const guide = guideBySlug(params.slug);
    if (!guide) throw notFound();
    return { guide };
  },
  head: ({ loaderData }) => {
    const guide = loaderData?.guide;
    if (!guide) return { meta: [{ title: "Guide — Nepal Auto World" }] };
    return {
      meta: [
        { title: `${guide.title} — Nepal Auto World` },
        { name: "description", content: guide.description },
        { name: "robots", content: seoRobots("index,follow") },
      ],
      links: [{ rel: "canonical", href: abs(`/guides/${guide.slug}`) }],
    };
  },
  notFoundComponent: () => (
    <main className="mx-auto max-w-3xl px-4 py-16">
      <h1 className="font-display text-4xl">Guide not found</h1>
      <Link to="/guides" className="mt-4 inline-block text-copper">
        All guides
      </Link>
    </main>
  ),
  component: GuidePage,
});

function GuidePage() {
  const { guide } = Route.useLoaderData();
  return (
    <main className="mx-auto max-w-3xl px-4 py-12">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            breadcrumbNode([
              { name: "Home", path: "/" },
              { name: "Guides", path: "/guides" },
              { name: guide.title, path: `/guides/${guide.slug}` },
            ]),
            {
              "@type": "Article",
              headline: guide.title,
              description: guide.description,
              inLanguage: ["en", "ne"],
            },
          ],
        }}
      />
      <p className="text-xs uppercase tracking-[0.18em] text-copper">Guide</p>
      <h1 className="mt-2 font-display text-5xl tracking-wide">{guide.title}</h1>
      <p className="mt-2 text-lg text-muted">{guide.titleNe}</p>
      <p className="mt-4 text-muted">{guide.description}</p>
      {guide.sections.map((section) => (
        <section key={section.heading} className="mt-8">
          <h2 className="font-display text-3xl tracking-wide">{section.heading}</h2>
          <p className="mt-1 text-sm text-copper">{section.headingNe}</p>
          <p className="mt-3 leading-relaxed text-muted">{section.body}</p>
          <p className="mt-3 leading-relaxed text-muted">{section.bodyNe}</p>
        </section>
      ))}
      <ul className="mt-10 flex flex-wrap gap-2">
        {guide.related.map((item) => (
          <li key={item.to}>
            <a href={item.to} className="inline-flex rounded-full border border-line px-3 py-2 text-sm hover:border-copper">
              {item.label}
            </a>
          </li>
        ))}
      </ul>
    </main>
  );
}
