import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { copyPgliteAssets, PGLITE_ASSET_NAMES } from "./copy-pglite-assets.mjs";

test("vite keeps PGLite external and fully traced for the Vercel function", () => {
  const vite = readFileSync(new URL("../vite.config.ts", import.meta.url), "utf8");
  assert.match(vite, /external:\s*\[[^\]]*@electric-sql\/pglite/);
  assert.match(vite, /traceDeps:\s*\[[^\]]*pglite\*/);
});

test("copies pglite.data next to the chunk that references it", () => {
  const root = mkdtempSync(join(tmpdir(), "pglite-assets-"));
  const source = join(root, "src");
  const libs = join(root, "out", "_libs");
  mkdirSync(source, { recursive: true });
  mkdirSync(libs, { recursive: true });
  for (const name of PGLITE_ASSET_NAMES) writeFileSync(join(source, name), `asset:${name}`);
  writeFileSync(join(libs, "chunk.mjs"), 'const data = new URL("./pglite.data", import.meta.url);');
  const copied = copyPgliteAssets([join(root, "out")], source);
  assert.equal(copied.length, 3);
  assert.equal(readFileSync(join(libs, "pglite.data"), "utf8"), "asset:pglite.data");
  assert.equal(readFileSync(join(libs, "initdb.wasm"), "utf8"), "asset:initdb.wasm");
  rmSync(root, { recursive: true, force: true });
});
