#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const targetRoot = path.join(os.homedir(), ".gemini", "config", "plugins");
const target = path.join(targetRoot, "workhub-antigravity-mods");

const args = new Set(process.argv.slice(2));
const forceBuild = args.has("--build");
const forceInstall = args.has("--install");
const withDeps = args.has("--with-deps");

function runNpm(npmArgs) {
  const cmd = process.platform === "win32" ? "npm.cmd" : "npm";
  const res = spawnSync(cmd, npmArgs, {
    cwd: __dirname,
    stdio: "inherit",
    shell: process.platform === "win32",
  });
  if (res.error) throw res.error;
  if (res.status !== 0) {
    throw new Error(`npm ${npmArgs.join(" ")} failed with exit code ${res.status}`);
  }
}

function fileMatches(a, b) {
  if (!fs.existsSync(a) || !fs.existsSync(b)) return false;
  return fs.readFileSync(a).equals(fs.readFileSync(b));
}

const distHtml = path.join(__dirname, "ui", "dist", "app.html");
const srcModules = path.join(__dirname, "node_modules");
const lockFile = path.join(__dirname, "package-lock.json");
const hasLock = fs.existsSync(lockFile);

if (forceBuild || !fs.existsSync(distHtml)) {
  console.log("Installing dependencies and building UI...");
  runNpm(hasLock ? ["ci"] : ["install"]);
  runNpm(["run", "build"]);
} else if (forceInstall || !fs.existsSync(srcModules)) {
  console.log("Installing runtime dependencies (--omit=dev)...");
  runNpm(hasLock ? ["ci", "--omit=dev"] : ["install", "--omit=dev"]);
}

fs.mkdirSync(targetRoot, { recursive: true });

if (fs.existsSync(target) && fs.lstatSync(target).isSymbolicLink()) {
  fs.unlinkSync(target);
}

fs.mkdirSync(target, { recursive: true });

const lockChanged =
  hasLock && !fileMatches(lockFile, path.join(target, "package-lock.json"));
const pkgChanged = !fileMatches(
  path.join(__dirname, "package.json"),
  path.join(target, "package.json"),
);

const alwaysCopy = [
  "plugin.json",
  "mcp_config.json",
  "package.json",
  "package-lock.json",
  "server",
  path.join("ui", "dist"),
];

for (const rel of alwaysCopy) {
  const src = path.join(__dirname, rel);
  if (!fs.existsSync(src)) continue;
  const dest = path.join(target, rel);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.cpSync(src, dest, { recursive: true, dereference: true, force: true });
}

// Copy node_modules when missing, explicitly requested, or dependencies changed,
// so live server locks do not block routine UI/server updates.
const destModules = path.join(target, "node_modules");
const needsDeps =
  withDeps || !fs.existsSync(destModules) || lockChanged || pkgChanged;
if (fs.existsSync(srcModules) && needsDeps) {
  fs.cpSync(srcModules, destModules, { recursive: true, dereference: true, force: true });
}

console.log(`Deployed to ${target}`);
