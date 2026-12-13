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
    console.error(`Target already exists and is not a symlink/junction: ${target}`);
    process.exit(1);
  }
}

const linkType = process.platform === "win32" ? "junction" : "dir";
fs.symlinkSync(__dirname, target, linkType);
console.log(`Linked ${target} -> ${__dirname}`);
