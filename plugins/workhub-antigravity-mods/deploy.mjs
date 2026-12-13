#!/usr/bin/env node
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const targetRoot = path.join(os.homedir(), ".gemini", "config", "plugins");
const target = path.join(targetRoot, "workhub-antigravity-mods");

fs.mkdirSync(targetRoot, { recursive: true });

if (fs.existsSync(target)) {
  const stat = fs.lstatSync(target);
  if (stat.isSymbolicLink()) {
    fs.unlinkSync(target);
  } else {
    fs.rmSync(target, { recursive: true, force: true });
  }
}

fs.mkdirSync(target, { recursive: true });

const copyTargets = [
  "plugin.json",
  "mcp_config.json",
  "package.json",
  "server",
  path.join("ui", "dist"),
  "node_modules",
];

for (const rel of copyTargets) {
  const src = path.join(__dirname, rel);
  if (!fs.existsSync(src)) continue;
  const dest = path.join(target, rel);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.cpSync(src, dest, { recursive: true, dereference: true });
}

console.log(`Deployed to ${target}`);
