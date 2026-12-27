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

export function cacheControlFor(pathname: string, method: string): string {
  if (method.toUpperCase() !== "GET" && method.toUpperCase() !== "HEAD") {
    return "private, no-store";
  }
  if (isPrivateStorePath(pathname)) return "private, no-store";
  // Public catalog HTML still reads live stock. Keep the shared cache short.
  return "public, max-age=0, s-maxage=30, stale-while-revalidate=60";
}

export function testRobotsTxt(): string {
  return `User-agent: *
Disallow: /
`;
}
