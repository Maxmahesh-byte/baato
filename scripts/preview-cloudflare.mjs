#!/usr/bin/env node
/**
 * Local Workers preview of the Cloudflare build.
 * Wrangler reads `.dev.vars` from the directory that holds the config file.
 */
import { copyFileSync, existsSync } from "node:fs";
import { spawn } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const config = join(root, ".output/server/wrangler.json");
if (!existsSync(config)) {
  console.error("Run npm run build:cloudflare first.");
  process.exit(1);
}
const devVars = join(root, ".dev.vars");
if (existsSync(devVars)) {
  copyFileSync(devVars, join(root, ".output/server/.dev.vars"));
}

const child = spawn(
  "npx",
  ["wrangler", "dev", "--config", config, "--local", "--ip", "127.0.0.1", "--port", "8787"],
  { cwd: root, stdio: "inherit" },
);
child.on("exit", (code, signal) => {
  if (signal) process.exit(1);
  process.exit(code ?? 1);
});
