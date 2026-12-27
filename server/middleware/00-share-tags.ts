/**
 * The platform share-card injector stamps site-wide og:title and og:description.
 * After that response is built, copy the page title and meta description onto
 * the share tags so a part page is shared with its own title and summary.
 * Branding tags and the share-card image are left as the platform set them.
 */

interface ShareEvent {
  url: URL;
  req: { method: string };
}

function metaContent(html: string, attr: "name" | "property", key: string): string | null {
  const pattern = new RegExp(
    `<meta\\b[^>]*\\b${attr}=["']${key}["'][^>]*\\bcontent=["']([^"']*)["'][^>]*>|<meta\\b[^>]*\\bcontent=["']([^"']*)["'][^>]*\\b${attr}=["']${key}["'][^>]*>`,
    "i",
  );
  const match = html.match(pattern);
  return match?.[1] ?? match?.[2] ?? null;
}

function setMeta(html: string, attr: "name" | "property", key: string, value: string): string {
  const escaped = value.replace(/&/g, "&amp;").replace(/"/g, "&quot;");
  const pattern = new RegExp(`<meta\\b[^>]*\\b${attr}=["']${key}["'][^>]*>`, "i");
  const tag = `<meta ${attr}="${key}" content="${escaped}">`;
  if (pattern.test(html)) return html.replace(pattern, tag);
  return html.replace(/<\/head>/i, `${tag}</head>`);
}

export function applyPageShareTags(html: string): string {
  const title = html.match(/<title\b[^>]*>([^<]*)<\/title>/i)?.[1]?.trim();
  const description = metaContent(html, "name", "description");
  if (!title && !description) return html;
  let next = html;
  if (title) {
    next = setMeta(next, "property", "og:title", title);
    next = setMeta(next, "name", "twitter:title", title);
  }
  if (description) {
    next = setMeta(next, "property", "og:description", description);
    next = setMeta(next, "name", "twitter:description", description);
  }
  return next;
}

export default async function shareTagsMiddleware(
  _event: ShareEvent,
  next: () => unknown | Promise<unknown>,
): Promise<unknown> {
  const result = await next();
  if (!(result instanceof Response)) return result;
  const type = result.headers.get("content-type") ?? "";
  if (!type.includes("text/html")) return result;
  const html = await result.text();
  const headers = new Headers(result.headers);
  headers.delete("content-length");
  return new Response(applyPageShareTags(html), {
    status: result.status,
    statusText: result.statusText,
    headers,
  });
}
