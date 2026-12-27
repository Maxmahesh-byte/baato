/** Cloudflare Workers cannot load PGLite's WASM filesystem. */
export class PGlite {
  constructor() {
    throw new Error(
      "PGLite is not available on Cloudflare Workers. Set DATABASE_URL to a Neon Postgres connection string.",
    );
  }
}
