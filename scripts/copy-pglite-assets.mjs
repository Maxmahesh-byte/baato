import { cpSync, existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

export const PGLITE_ASSET_NAMES = ["pglite.data", "pglite.wasm", "initdb.wasm"];

const ASSET_NEEDLES = ["pglite.data", "pglite.wasm", "initdb.wasm"];

/**
 * Directories whose JS opens a PGLite asset via import.meta.url, plus any
 * copied package `dist` folder. Nitro's Vercel output looks up
 * `./pglite.data` next to the chunk (often `/var/task/_libs/pglite.data`).
 * @param {string} root
 */
export function assetDirectories(root) {
  /** @type {Set<string>} */
  const dirs = new Set();
  /** @param {string} dir */
  function walk(dir) {
    let entries;
    try {
      entries = readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) {
        if (entry.name === ".git") continue;
        walk(path);
        continue;
      }
      if (!/\.(?:mjs|cjs|js)$/.test(entry.name)) continue;
      let text = "";
      try {
        const size = statSync(path).size;
        if (size > 8_000_000) continue;
        text = readFileSync(path, "utf8");
      } catch {
        continue;
      }
      if (ASSET_NEEDLES.some((needle) => text.includes(needle))) dirs.add(dirname(path));
      const normalized = path.replaceAll("\\", "/");
      if (normalized.endsWith("/@electric-sql/pglite/dist/index.js")) dirs.add(dirname(path));
    }
  }
  walk(root);
  return [...dirs];
}

/**
 * Copy the three PGLite runtime files into every directory that references them.
 * @param {string[]} roots
 * @param {string} sourceDir
 */
export function copyPgliteAssets(roots, sourceDir) {
  /** @type {string[]} */
  const copied = [];
  for (const name of PGLITE_ASSET_NAMES) {
    if (!existsSync(join(sourceDir, name))) {
      throw new Error(`PGLite asset missing: ${join(sourceDir, name)}`);
    }
  }
  for (const root of roots) {
    if (!existsSync(root)) continue;
    for (const dir of assetDirectories(root)) {
      for (const name of PGLITE_ASSET_NAMES) {
        const target = join(dir, name);
        cpSync(join(sourceDir, name), target);
        copied.push(target);
      }
    }
  }
  return copied;
}

function main() {
  const root = dirname(dirname(fileURLToPath(import.meta.url)));
  const sourceDir = join(root, "node_modules/@electric-sql/pglite/dist");
  const outputs = [join(root, ".vercel/output"), join(root, ".output")].filter(existsSync);
  if (!outputs.length) {
    console.log("[pglite] no build output yet; skipping asset copy");
    return;
  }
  const copied = copyPgliteAssets(outputs, sourceDir);
  if (!copied.length) {
    console.warn(
      "[pglite] build output has no reference to pglite.data. If the function still bundles PGLite, the fallback will throw ENOENT.",
    );
    return;
  }
  console.log(`[pglite] copied ${PGLITE_ASSET_NAMES.join(", ")} into ${copied.length / PGLITE_ASSET_NAMES.length} director${copied.length / PGLITE_ASSET_NAMES.length === 1 ? "y" : "ies"}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main();
}
