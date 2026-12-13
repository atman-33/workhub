import { execFile } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

const IGNORED_PREFIXES = ["tasks/", "_ai/", ".claude/", ".workhub/", ".agents/"];
const DEFAULT_CONTEXT_LIMIT = 1_000_000;

export function estimateTokensFromText(text) {
  let ascii = 0;
  let nonAscii = 0;
  for (let i = 0; i < text.length; i++) {
    if (text.charCodeAt(i) <= 0x7f) ascii++;
    else nonAscii++;
  }
  return Math.round(ascii / 4 + nonAscii / 1.5);
}

export function estimateTokensFromJsonl(raw) {
  let total = 0;
  const lines = raw.split("\n");
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    try {
      const obj = JSON.parse(trimmed);
      if (typeof obj.content === "string") {
        total += estimateTokensFromText(obj.content);
      } else {
        total += estimateTokensFromText(trimmed);
      }
    } catch {
      total += estimateTokensFromText(trimmed);
    }
  }
  return total;
}

export function estimateLatestContextUsage(
  brainDir = path.join(os.homedir(), ".gemini", "antigravity", "brain"),
) {
  try {
    const entries = fs.readdirSync(brainDir, { withFileTypes: true });
    let latestPath = "";
    let latestMtime = -1;

    for (const entry of entries) {
      if (!entry.isDirectory()) continue;
      const logsDir = path.join(brainDir, entry.name, ".system_generated", "logs");
      for (const name of ["transcript_full.jsonl", "transcript.jsonl"]) {
        const candidate = path.join(logsDir, name);
        try {
          const stat = fs.statSync(candidate);
          if (stat.isFile() && stat.mtimeMs > latestMtime) {
            latestMtime = stat.mtimeMs;
            latestPath = candidate;
          }
          break;
        } catch {
          // try next candidate
        }
      }
    }

    if (!latestPath) return null;
    const raw = fs.readFileSync(latestPath, "utf8");
    const tokens = estimateTokensFromJsonl(raw);
    const limit = DEFAULT_CONTEXT_LIMIT;
    const percent = Math.min(100, Math.round((tokens / limit) * 100));
    return { tokens, limit, percent };
  } catch {
    return null;
  }
}

export function parseGitPorcelainFiles(stdout, vault) {
  const files = [];
  for (const rawLine of stdout.split(/\r?\n/)) {
    if (!rawLine || rawLine.length < 4) continue;
    const status = rawLine.slice(0, 2).trim() || "M";
    let rel = rawLine.slice(3).trim();
    const arrowIdx = rel.indexOf(" -> ");
    if (arrowIdx !== -1) rel = rel.slice(arrowIdx + 4).trim();
    rel = rel.replace(/^"(.*)"$/, "$1").replace(/\\/g, "/");
    if (!rel) continue;
    if (IGNORED_PREFIXES.some((p) => rel.startsWith(p))) continue;
    files.push({
      relPath: rel,
      absPath: path.join(vault, rel).replace(/\\/g, "/"),
      status,
    });
    if (files.length >= 30) break;
  }
  return files;
}

async function getVaultGitInfo(vault) {
  if (!vault) return { branch: "", files: [] };
  let branch = "";
  let files = [];

  try {
    const { stdout } = await execFileAsync(
      "git",
      ["-C", vault, "rev-parse", "--abbrev-ref", "HEAD"],
      { timeout: 2500 },
    );
    branch = stdout.trim();
    if (branch === "HEAD") {
      const { stdout: sha } = await execFileAsync(
        "git",
        ["-C", vault, "rev-parse", "--short", "HEAD"],
        { timeout: 2500 },
      );
      branch = sha.trim();
    }
  } catch {
    branch = "";
  }

  try {
    const { stdout } = await execFileAsync(
      "git",
      ["-C", vault, "status", "--porcelain", "-uall"],
      { timeout: 2500 },
    );
    files = parseGitPorcelainFiles(stdout, vault);
  } catch {
    files = [];
  }

  return { branch, files };
}

export async function getSessionStatus(vault) {
  const folderName = vault ? path.basename(vault) : "";
  const parentDir = vault ? path.dirname(vault) : "";
  const [gitInfo, context] = await Promise.all([
    getVaultGitInfo(vault),
    Promise.resolve(estimateLatestContextUsage()),
  ]);

  return {
    folderName,
    parentDir,
    branch: gitInfo.branch,
    files: gitInfo.files,
    context,
  };
}
