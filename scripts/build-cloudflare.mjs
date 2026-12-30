#!/usr/bin/env node
/**
 * Production build for Cloudflare Workers.
 *
 * Leaves `npm run build` on the Vercel preset. This script asks Nitro for the
 * `cloudflare_module` output. Database migrations are a separate step
 * (`npm run db:migrate`) so a Worker build does not need a live DATABASE_URL.
 *
 * robots.txt and sitemap.xml stay out of the Worker asset bundle. Nitro serves
 * matching public files from ASSETS before app middleware, which would skip the
 * workers.dev noindex robots response.
 */
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, renameSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const seoFiles = ["robots.txt", "sitemap.xml"];

function run(command, args, extraEnv = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd: root,
      stdio: "inherit",
      env: { ...process.env, ...extraEnv },
    });
    child.on("error", reject);
    child.on("exit", (code, signal) => {
      if (signal) reject(new Error(`${command} ${args.join(" ")} killed by ${signal}`));
      else if (code) reject(new Error(`${command} ${args.join(" ")} exited ${code}`));
      else resolve();
    });
  });
}

function stashSeoFiles() {
  mkdirSync(join(root, ".cf-seo-stash"), { recursive: true });
  for (const name of seoFiles) {
    const from = join(root, "public", name);
    const to = join(root, ".cf-seo-stash", name);
    if (existsSync(from)) renameSync(from, to);
  }
}

function restoreSeoFiles() {
  for (const name of seoFiles) {
    const stashed = join(root, ".cf-seo-stash", name);
    const dest = join(root, "public", name);
    if (existsSync(stashed)) renameSync(stashed, dest);
  }
}

stashSeoFiles();
try {
  await run(process.execPath, ["scripts/with-app-env.mjs", "vite", "build"], {
    NITRO_PRESET: "cloudflare_module",
    CLOUDFLARE_BUILD: "1",
  });
} finally {
  restoreSeoFiles();
}

const assetsDir = join(root, ".output/public/assets");
const cssName = existsSync(assetsDir)
  ? (await import("node:fs")).readdirSync(assetsDir).find((name) => name.startsWith("styles-") && name.endsWith(".css"))
  : undefined;
if (cssName) {
  const { copyFileSync } = await import("node:fs");
  copyFileSync(join(assetsDir, cssName), join(root, ".output/public/store.css"));
}

console.log("[cloudflare] build finished. Apply migrations with DATABASE_URL=... npm run db:migrate");
console.log("[cloudflare] preview locally with: npm run preview:cloudflare");
