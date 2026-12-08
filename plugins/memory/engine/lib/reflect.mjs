// When `memory-reflect` last ran on this machine.
//
// The stamp is machine-local, like capture health: it describes this
// machine's database, not the vault. Nothing reminds a session about it any
// more — the brief only reports that recording has stopped (T-1652).
import { readFileSync, writeFileSync } from "node:fs";
import { reflectStatePath } from "./paths.mjs";

/** @returns {{ lastReflectAt: number | null }} seconds since the epoch */
export function readReflectState() {
  try {
    const state = JSON.parse(readFileSync(reflectStatePath(), "utf8"));
    return { lastReflectAt: typeof state.lastReflectAt === "number" ? state.lastReflectAt : null };
  } catch {
    return { lastReflectAt: null };
  }
}

/** Record that reflect finished now. Called as the skill's last step. */
export function markReflected(now = Date.now() / 1000) {
  writeFileSync(reflectStatePath(), JSON.stringify({ lastReflectAt: now }, null, 2));
  return now;
}
