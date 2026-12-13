import { execFile } from "node:child_process";
import path from "node:path";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

const IGNORED_PREFIXES = ["tasks/", "_ai/", ".claude/", ".workhub/", ".agents/"];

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
  const gitInfo = await getVaultGitInfo(vault);

  return {
    folderName,
    parentDir,
    branch: gitInfo.branch,
    files: gitInfo.files,
  };
}
