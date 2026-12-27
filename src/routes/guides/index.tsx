import { createFileRoute, Link } from "@tanstack/react-router";
import { guides } from "@/lib/guides";
import { seoRobots } from "@/lib/request-host";
import { abs } from "@/lib/site";

export const Route = createFileRoute("/guides/")({
  head: () => ({
    meta: [
      { title: "Maintenance guides — Nepal Auto World" },
      {
        name: "description",
        content:
          "Short maintenance notes in English and Nepali for cars, bikes, and EVs in Nepal, with links to quote a part.",
      },
      { name: "robots", content: seoRobots("index,follow") },
    ],
    links: [{ rel: "canonical", href: abs("/guides") }],
  }),
  component: GuidesIndex,
});

function GuidesIndex() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-12">
      <p className="text-xs uppercase tracking-[0.18em] text-copper">Guides</p>
      <h1 className="mt-2 font-display text-5xl tracking-wide">Maintenance notes</h1>
      <p className="mt-3 text-muted">
        Original notes for owners and workshops. English and Nepali are on each page. These pages do
        not replace a workshop inspection.
      </p>
      <ul className="mt-8 grid gap-4">
        {guides.map((guide) => (
          <li key={guide.slug}>
            <Link
              to="/guides/$slug"
              params={{ slug: guide.slug }}
              className="block rounded-2xl border border-line bg-surface p-5 hover:border-copper"
            >
              <h2 className="font-display text-3xl tracking-wide">{guide.title}</h2>
              <p className="mt-1 text-sm text-muted">{guide.titleNe}</p>
              <p className="mt-2 text-sm text-muted">{guide.description}</p>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
