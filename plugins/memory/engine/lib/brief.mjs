// What a session is told about memory before its first prompt: only that
// recording has stopped, when it has.
//
// Everything else a session needs is pulled: the wiki by grep, past
// conversations by `memory-recall` (T-1652). The warning stays pushed because
// a memory that has quietly stopped working looks exactly like a memory with
// nothing to say (T-0366), so nobody would think to ask.
import { captureHealthLine } from "./capture.mjs";
import { legacyDbStranded, strandedDbNotice } from "./paths.mjs";

/** The warnings for this vault, or "" when memory is recording normally. */
export function buildBrief(vault) {
  return [captureHealthLine(), legacyDbStranded(vault) ? strandedDbNotice() : ""]
    .filter(Boolean)
    .join("\n\n");
}
