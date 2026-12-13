#!/usr/bin/env node
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const targetRoot = path.join(os.homedir(), ".gemini", "config", "plugins");
const target = path.join(targetRoot, "workhub-antigravity-mods");

fs.mkdirSync(targetRoot, { recursive: true });

if (fs.existsSync(target) && fs.lstatSync(target).isSymbolicLink()) {
  fs.unlinkSync(target);
}

fs.mkdirSync(target, { recursive: true });

const alwaysCopy = ["plugin.json", "mcp_config.json", "package.json", "server", path.join("ui", "dist")];

for (const rel of alwaysCopy) {
  const src = path.join(__dirname, rel);
  if (!fs.existsSync(src)) continue;
  const dest = path.join(target, rel);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.cpSync(src, dest, { recursive: true, dereference: true, force: true });
}

// Copy node_modules only when missing (or --with-deps) so live server locks do not block UI/server updates.
const withDeps = process.argv.includes("--with-deps");
const srcModules = path.join(__dirname, "node_modules");
const destModules = path.join(target, "node_modules");
if (fs.existsSync(srcModules) && (withDeps || !fs.existsSync(destModules))) {
  fs.cpSync(srcModules, destModules, { recursive: true, dereference: true, force: true });
}

console.log(`Deployed to ${target}`);
