#!/usr/bin/env node
/**
 * Insert the initial quote-only catalog into products.
 * Existing SKUs and slugs are left unchanged, including saved prices and edits.
 *
 *   DATABASE_URL='postgresql://…' npm run db:seed-catalog
 */
import { spawnSync } from "node:child_process";

const result = spawnSync(
  process.execPath,
  ["--experimental-strip-types", "--import", "./scripts/register-ts-extension.mjs", "scripts/seed-catalog.ts"],
  { stdio: "inherit", env: process.env },
);
process.exit(result.status ?? 1);
