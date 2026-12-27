/** Hosts that belong to a Cloudflare test deploy, not the shop domain. */
export function isWorkersDevHost(host: string): boolean {
  const hostname = host.trim().toLowerCase().replace(/\.$/, "").split(":")[0] ?? "";
  return hostname === "workers.dev" || hostname.endsWith(".workers.dev");
}

const PRIVATE_PREFIXES = ["/admin", "/cart", "/orders", "/api", "/_server", "/_serverFn"];

/** Paths whose HTML or JSON can contain a customer, cart, checkout, or desk payload. */
export function isPrivateStorePath(pathname: string): boolean {
  const path = pathname.split("?", 1)[0] ?? pathname;
  if (path === "/cart" || path === "/admin") return true;
  return PRIVATE_PREFIXES.some((prefix) => path === prefix || path.startsWith(`${prefix}/`));
}

export function isCacheablePublicGet(pathname: string, method: string): boolean {
  const verb = method.toUpperCase();
  if (verb !== "GET" && verb !== "HEAD") return false;
  return !isPrivateStorePath(pathname);
}

export function cacheControlFor(pathname: string, method: string): string {
  if (!isCacheablePublicGet(pathname, method)) return "private, no-store";
  // Short shared TTL so admin stock and garage edits show up promptly.
  // Workers Cache keys include the Worker version, so a new deploy starts cold.
  return "public, max-age=0, s-maxage=15";
}

export function testRobotsTxt(): string {
  return `User-agent: *
Disallow: /
`;
}

/** Make the HTML robots meta match the test-host noindex header. */
export function rewriteTestHostRobots(html: string): string {
  return html.replace(
    /<meta\s+name="robots"\s+content="[^"]*"\s*\/?>/gi,
    '<meta name="robots" content="noindex,nofollow"/>',
  );
}

export function isNeonDatabaseUrl(url: string): boolean {
  try {
    const host = new URL(url).hostname.toLowerCase();
    return host === "neon.tech" || host.endsWith(".neon.tech");
  } catch {
    return false;
  }
}
