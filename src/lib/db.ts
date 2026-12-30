import { pendingMigrations } from "../../scripts/migration-plan.mjs";
import { isNeonDatabaseUrl } from "./cloudflare-http.ts";
import { isCloudflareWorkers, readRuntimeEnv } from "./runtime-env.ts";

/** Which database backend is active. */
export type DbSource = "neon" | "pglite";

function databaseUrl(): string | undefined {
  return readRuntimeEnv("DATABASE_URL");
}

/**
 * Active backend: real **Postgres** when `DATABASE_URL` is set (Neon on deploy),
 * otherwise a local embedded **PGLite** so Node preview still boots with nothing
 * configured. Cloudflare Workers cannot run PGLite — that runtime requires
 * `DATABASE_URL`.
 */
export function getDbSource(): DbSource {
  if (databaseUrl()) return "neon";
  if (isCloudflareWorkers()) return "neon";
  return "pglite";
}

/**
 * Minimal shared SQL surface, satisfied by both Neon and PGLite. Both the
 * tagged-template and `.query()` forms resolve to an array of row objects:
 *
 *   const sql = await getSql();
 *   const rows = await sql`select * from todos where id = ${id}`; // parameterized
 *   const rows2 = await sql.query("select * from todos where id = $1", [id]);
 */
export interface Sql {
  <T = Record<string, unknown>>(
    strings: TemplateStringsArray,
    ...values: unknown[]
  ): Promise<T[]>;
  query<T = Record<string, unknown>>(
    text: string,
    params?: unknown[],
  ): Promise<T[]>;
}

/**
 * Init state lives on globalThis as promises: dev HMR creates new instances of
 * this module, and two instances racing module-level state would open a second
 * pool or run two concurrent PGLite migration passes (whose duplicate
 * `_migrations` insert rejects — and would get memoized, poisoning every later
 * `getSql()`). A failed init clears its slot so the next call retries.
 *
 * Cloudflare Workers must not keep a `pg` Pool across requests: a reused
 * connection hangs on the second invocation. Worker pools live in
 * AsyncLocalStorage for the current request only.
 */
const globalRef = globalThis as typeof globalThis & {
  __pgSqlPromise__?: Promise<Sql>;
  __pgPool__?: import("pg").Pool;
  __pgliteInstance__?: Promise<import("@electric-sql/pglite").PGlite>;
  __pgliteMigrateChain__?: Promise<void>;
  __pgAls__?: import("node:async_hooks").AsyncLocalStorage<WorkerDbStore>;
};

type WorkerDbStore = {
  pool?: import("pg").Pool;
  sql?: Sql;
  neonSql?: Sql;
  catalog?: Promise<unknown>;
};

/** Request-scoped slot for the merged storefront catalog. Cleared when the request ends. */
export async function requestCatalogSlot(): Promise<{ catalog?: Promise<unknown> } | null> {
  if (!isCloudflareWorkers()) return null;
  const als = await workerAls();
  return als.getStore() ?? null;
}

/**
 * Result-type parity: Postgres sends every value as text plus a type OID — the
 * JS value is the DRIVER's parsing choice, and pg and PGLite disagree (pg:
 * int8 -> string, date -> local-midnight Date; PGLite: int8 -> BigInt, which
 * JSON.stringify rejects, date -> UTC Date). Normalize both so preview and
 * production return identical, JSON-safe shapes:
 *   int8/bigint (incl. count(*)) -> number (past 2^53 loses precision — cast
 *                                   `::text` if you ever need huge integers)
 *   date                         -> 'YYYY-MM-DD' string
 *   interval                     -> Postgres interval text
 * numeric already comes back as a string on both (arbitrary precision).
 */
const OID_INT8 = 20;
const OID_DATE = 1082;
const OID_INTERVAL = 1186;
const identity = (v: string) => v;

type Run = <T>(text: string, params: unknown[]) => Promise<T[]>;

/** Wrap a query runner in the tagged-template + `.query()` `Sql` surface. */
function toSql(run: Run): Sql {
  const sql = (async <T = Record<string, unknown>>(
    strings: TemplateStringsArray,
    ...values: unknown[]
  ): Promise<T[]> => {
    // Rebuild with $1, $2, … placeholders so values stay parameterized.
    let text = strings[0];
    for (let i = 0; i < values.length; i += 1) text += `$${i + 1}${strings[i + 1]}`;
    return run<T>(text, values);
  }) as unknown as Sql;
  sql.query = <T = Record<string, unknown>>(text: string, params: unknown[] = []) =>
    run<T>(text, params);
  return sql;
}

function requireDatabaseUrl(): string {
  const url = databaseUrl();
  if (url) return url;
  throw new Error(
    "DATABASE_URL is required on Cloudflare Workers. PGLite cannot run in the Workers runtime.",
  );
}

async function loadPg(): Promise<typeof import("pg")> {
  const pg = await import("pg");
  pg.types.setTypeParser(OID_INT8, Number);
  pg.types.setTypeParser(OID_DATE, identity);
  pg.types.setTypeParser(OID_INTERVAL, identity);
  return pg;
}

function createNodeSql(): Promise<Sql> {
  globalRef.__pgSqlPromise__ ??= (async () => {
    // Regular Postgres driver: node-postgres (`pg`) — works directly with Neon's
    // pooled endpoint. One pool per process; warm serverless instances reuse it.
    const { Pool } = await loadPg();
    const pool = new Pool({ connectionString: requireDatabaseUrl() });
    globalRef.__pgPool__ = pool;
    return toSql(async <T>(text: string, params: unknown[]) => {
      const res = await pool.query(text, params);
      return res.rows as T[];
    });
  })().catch((err) => {
    globalRef.__pgSqlPromise__ = undefined;
    throw err;
  });
  return globalRef.__pgSqlPromise__;
}

async function workerAls(): Promise<import("node:async_hooks").AsyncLocalStorage<WorkerDbStore>> {
  if (!globalRef.__pgAls__) {
    const { AsyncLocalStorage } = await import("node:async_hooks");
    globalRef.__pgAls__ = new AsyncLocalStorage<WorkerDbStore>();
  }
  return globalRef.__pgAls__;
}

async function openWorkerPool(): Promise<WorkerDbStore> {
  const { Pool } = await loadPg();
  // One connection per request. Workers allow 6 simultaneous outgoing
  // connections; checkout transactions need a dedicated client from this pool.
  const pool = new Pool({ connectionString: requireDatabaseUrl(), max: 1 });
  const sql = toSql(async <T>(text: string, params: unknown[]) => {
    const res = await pool.query(text, params);
    return res.rows as T[];
  });
  return { pool, sql };
}

async function neonHttpSql(): Promise<Sql> {
  const { neon } = await import("@neondatabase/serverless");
  const query = neon(requireDatabaseUrl());
  return toSql(async <T>(text: string, params: unknown[]) => {
    const rows = await query.query(text, params);
    return rows as T[];
  });
}

async function workerStore(): Promise<WorkerDbStore> {
  const als = await workerAls();
  const store = als.getStore();
  if (!store) {
    throw new Error(
      "Cloudflare Workers needs a request-scoped database handle. DATABASE_URL must be set, and queries must run inside the request middleware.",
    );
  }
  return store;
}

async function ensureWorkerPg(store: WorkerDbStore): Promise<WorkerDbStore> {
  if (store.pool && store.sql) return store;
  const opened = await openWorkerPool();
  store.pool = opened.pool;
  store.sql = opened.sql;
  return store;
}

/**
 * Run `fn` with a request-scoped database handle on Cloudflare Workers.
 * Node / Vercel keep the process-wide pool and ignore this wrapper.
 * Neon reads use HTTP and do not open a TCP pool. The pool is opened only
 * when a transaction needs a session, then closed at the end of the request.
 */
export async function withRequestDb<T>(fn: () => Promise<T>): Promise<T> {
  if (!isCloudflareWorkers()) return fn();
  const als = await workerAls();
  if (als.getStore()) return fn();
  // Pages that never touch Postgres should still render when DATABASE_URL is
  // missing; the first query then throws a clear configuration error.
  if (!databaseUrl()) return fn();
  const store: WorkerDbStore = {};
  try {
    return await als.run(store, fn);
  } finally {
    await store.pool?.end().catch(() => undefined);
  }
}

async function createWorkerSql(): Promise<Sql> {
  const store = await workerStore();
  const url = requireDatabaseUrl();
  if (isNeonDatabaseUrl(url)) {
    store.neonSql ??= await neonHttpSql();
    return store.neonSql;
  }
  const ready = await ensureWorkerPg(store);
  return ready.sql!;
}

async function createPgliteSql(): Promise<Sql> {
  // Embedded Postgres, imported on demand so it never loads on the Neon path.
  // One in-memory instance per process, shared across HMR module instances, so
  // data survives source edits (it resets on dev-server restart).
  globalRef.__pgliteInstance__ ??= (async () => {
    const { PGlite } = await import("@electric-sql/pglite");
    const pg = new PGlite({
      parsers: {
        [OID_INT8]: Number,
        [OID_DATE]: identity,
        [OID_INTERVAL]: identity,
      },
    });
    await pg.waitReady;
    await pg.exec(
      "create table if not exists _migrations (name text primary key, applied_at timestamptz not null default now())",
    );
    return pg;
  })().catch((err) => {
    globalRef.__pgliteInstance__ = undefined;
    throw err;
  });
  const pg = await globalRef.__pgliteInstance__;

  // Apply migrations/ (the single schema source) so preview matches production.
  // SQL is inlined by the bundler via import.meta.glob (no runtime fs); applied
  // files are tracked in _migrations. The glob does not descend, so the opt-in
  // auth schema under migrations/auth/ stays out. Runs once per module instance
  // — so an HMR reload after adding a migration file applies it live — with
  // passes serialized on a global chain so concurrent callers never
  // double-apply.
  const migrate = async (): Promise<void> => {
    const migrations = import.meta.glob("/migrations/*.sql", {
      query: "?raw",
      import: "default",
      eager: true,
    }) as Record<string, string>;
    const doneRows = await pg.query<{ name: string }>(
      "select name from _migrations",
    );
    const done = doneRows.rows.map((r) => r.name);
    for (const { name, path } of pendingMigrations(Object.keys(migrations), done)) {
      // Apply + record atomically (parity with scripts/migrate.mjs) so a failed
      // statement can't leave a file half-applied but untracked.
      await pg.transaction(async (tx) => {
        await tx.exec(migrations[path]);
        await tx.query("insert into _migrations (name) values ($1)", [name]);
      });
    }
  };
  const pass = (globalRef.__pgliteMigrateChain__ ?? Promise.resolve())
    .catch(() => undefined) // an earlier failed pass must not wedge the chain
    .then(migrate);
  globalRef.__pgliteMigrateChain__ = pass;
  await pass;

  return toSql(async <T>(text: string, params: unknown[]) => {
    const result = await pg.query<T>(text, params);
    return result.rows;
  });
}

let sqlPromise: Promise<Sql> | null = null;

async function createSql(): Promise<Sql> {
  if (typeof window !== "undefined") {
    throw new Error(
      "@/lib/db is server-only — call getSql() from a createServerFn handler " +
        "or a server route loader, never from client code.",
    );
  }
  if (isCloudflareWorkers()) return createWorkerSql();
  return databaseUrl() ? createNodeSql() : createPgliteSql();
}

/**
 * Run `fn` inside a single Postgres transaction (Neon pool client, or PGLite).
 * Use this for order capture and invoice numbering so a crash cannot mark an
 * order paid without its invoice, or the reverse. The callback must use the
 * `sql` argument it is given — not `getSql()` — or it will run outside the
 * transaction.
 */
export async function withTransaction<T>(fn: (sql: Sql) => Promise<T>): Promise<T> {
  if (typeof window !== "undefined") {
    throw new Error("withTransaction is server-only");
  }
  if (isCloudflareWorkers()) {
    const als = await workerAls();
    const existing = als.getStore();
    const store = await ensureWorkerPg(existing ?? (await openWorkerPool()));
    const client = await store.pool!.connect();
    const sql = toSql(async <TRow>(text: string, params: unknown[]) => {
      const res = await client.query(text, params);
      return res.rows as TRow[];
    });
    try {
      await client.query("BEGIN");
      const result = await fn(sql);
      await client.query("COMMIT");
      return result;
    } catch (err) {
      try {
        await client.query("ROLLBACK");
      } catch {
        // The connection may already be dead. Keep the original error.
      }
      throw err;
    } finally {
      client.release();
      if (!existing) await store.pool?.end().catch(() => undefined);
    }
  }
  await getSql();
  if (databaseUrl()) {
    const pool = globalRef.__pgPool__;
    if (!pool) throw new Error("Postgres pool is not ready");
    const client = await pool.connect();
    const sql = toSql(async <TRow>(text: string, params: unknown[]) => {
      const res = await client.query(text, params);
      return res.rows as TRow[];
    });
    try {
      await client.query("BEGIN");
      const result = await fn(sql);
      await client.query("COMMIT");
      return result;
    } catch (err) {
      try {
        await client.query("ROLLBACK");
      } catch {
        // The connection may already be dead. Keep the original error.
      }
      throw err;
    } finally {
      client.release();
    }
  }
  const pg = await globalRef.__pgliteInstance__;
  if (!pg) throw new Error("PGLite is not ready");
  return pg.transaction(async (tx) => {
    const sql = toSql(async <TRow>(text: string, params: unknown[]) => {
      const result = await tx.query<TRow>(text, params);
      return result.rows;
    });
    return fn(sql);
  });
}

/**
 * Get the shared, **server-only** SQL client. Neon/Postgres when `DATABASE_URL`
 * is set, otherwise the local PGLite fallback. Memoized on Node — safe to call
 * per request. On Workers the pool is request-scoped.
 *
 * Schema comes from `migrations/*.sql`. Node PGLite applies them automatically.
 * Postgres (Vercel or Cloudflare) needs `npm run db:migrate`.
 */
export function getSql(): Promise<Sql> {
  if (isCloudflareWorkers()) return createWorkerSql();
  sqlPromise ??= createSql().catch((err) => {
    sqlPromise = null; // don't memoize failures — let the next call retry
    throw err;
  });
  return sqlPromise;
}

/**
 * The shared PGLite instance (preview only), with `migrations/*.sql` applied.
 * Lets Better Auth persist to the SAME embedded DB as app data in preview (via a
 * Kysely dialect). Throws when `DATABASE_URL` is set (that path uses Neon).
 */
export async function getPglite(): Promise<import("@electric-sql/pglite").PGlite> {
  if (getDbSource() !== "pglite") {
    throw new Error("getPglite() is only available on the PGLite fallback (no DATABASE_URL)");
  }
  await getSql();
  const pg = await globalRef.__pgliteInstance__;
  if (!pg) throw new Error("PGLite instance failed to initialize");
  return pg;
}

/**
 * Finish DB bootstrap before the server handles traffic.
 *
 * - **PGLite** (preview / no `DATABASE_URL`): open the in-memory DB and apply
 *   `migrations/*.sql`. Idempotent — concurrent callers share one promise.
 * - **Postgres**: no-op (pool is created lazily on first query).
 *
 * Vite `configureServer` awaits this at dev startup; production imports of this
 * module kick it off immediately (see bottom of file).
 */
export function ensureDbReady(): Promise<void> {
  if (getDbSource() !== "pglite") return Promise.resolve();
  return getSql().then(() => undefined);
}

// Server-only eager start: kick PGLite bootstrap as soon as this module loads in
// Node. Client bundles never hit this path (`getSql` throws in the browser).
const globalBoot = globalThis as typeof globalThis & {
  __pgBootstrapPromise__?: Promise<void>;
};
// `import.meta.glob` exists only in the Vite bundle. A plain Node test import
// has no glob, so kicking PGLite here would reject and fail the test runner.
if (
  typeof window === "undefined" &&
  !isCloudflareWorkers() &&
  getDbSource() === "pglite" &&
  typeof import.meta.glob === "function"
) {
  globalBoot.__pgBootstrapPromise__ ??= ensureDbReady().catch((err) => {
    globalBoot.__pgBootstrapPromise__ = undefined;
    console.error("[db] PGLite bootstrap failed:", err);
    throw err;
  });
}
