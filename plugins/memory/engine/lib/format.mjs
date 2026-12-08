// Formatting for search results (kizami's injector.py output format, in
// Japanese by design — the text is conversation context for the agent, not
// repository documentation).
// Output budget per memory. user_text gets more room than assistant_text
// because the topic appears at the head of the question; both caps keep a
// 5-item result bounded even when giant pastes were stored verbatim.
const USER_TEXT_MAX = 500;
const ASSISTANT_TEXT_MAX = 200;

function clip(text, max) {
  return text.length > max ? `${text.slice(0, max)}…` : text;
}

export function formatMemories(memories, { header = "## 関連メモリ", full = false } = {}) {
  if (!memories.length) return `${header}\nなし`;
  const lines = [header, "（注: workhub メモリエンジンが自動取得した過去の会話の断片です）", ""];
  memories.forEach((mem, i) => {
    const date = (mem.timestamp ?? "").slice(0, 10) || "不明";
    const label = mem.task_id ? `${date} / ${mem.task_id}` : date;
    lines.push(`### ${i + 1}. ${label}`);
    lines.push(`**あなた**: ${full ? mem.user_text : clip(mem.user_text ?? "", USER_TEXT_MAX)}`);
    lines.push(`**Claude**: ${full ? mem.assistant_text : clip(mem.assistant_text ?? "", ASSISTANT_TEXT_MAX)}`);
    lines.push("");
  });
  return lines.join("\n").trimEnd();
}

/**
 * Search results from `memory/notes/`, one line each: the note to open, what
 * kind of record it is, and the line that says what it holds. The note is the
 * thing to cite — this only gets you to it.
 */
export function formatNotes(hits, { vault = "", total = hits.length, terms = [], filters = {} } = {}) {
  const conditions = Object.entries(filters)
    .filter(([, v]) => v)
    .map(([k, v]) => `${k}=${v}`);
  const what = [terms.length ? `「${terms.join(" ")}」` : "", ...conditions].filter(Boolean).join(" ") || "全件";
  if (!hits.length) {
    return `## ノート検索（${what}）\n該当なし。言い換えて探すか、\`recall\` で会話の逐語を探す。`;
  }
  const more = total > hits.length ? `（${total}件中${hits.length}件）` : `（${total}件）`;
  const lines = [`## ノート検索（${what}）${more}`];
  for (const note of hits) {
    const fm = note.frontmatter ?? {};
    const kind = [fm.type, fm.status].filter(Boolean).join("/") || "untyped";
    const when = fm.decided ? ` ${fm.decided}` : "";
    const gist =
      note.observations?.find((o) => o.category === "decision")?.text ??
      note.body.split(/\r?\n/).find((l) => l.trim() && !l.startsWith("#"))?.trim() ??
      "";
    const rel = note.path.startsWith(vault) ? note.path.slice(vault.length + 1) : note.path;
    lines.push(`- [[${note.slug}]] (${kind}${when}) — ${clip(gist, 120)}`);
    lines.push(`  ${rel.replaceAll("\\", "/")}`);
  }
  return lines.join("\n");
}

/** The `axes` report: which decision-policy entries nobody has cited lately. */
export function formatAxisUsage(usage) {
  if (usage.status === "off") {
    return "axes: not tracking — the policy has no `axes_since:` in its frontmatter.";
  }
  if (usage.status === "collecting") {
    return `axes: counting citations since ${usage.since}; nothing to report for ${usage.remaining} more day(s).`;
  }
  if (!usage.unused.length) {
    return `axes: every entry outside \`## Always ask\` was cited in the last ${usage.days} days.`;
  }
  const lines = [
    `axes: ${usage.unused.length} entr${usage.unused.length === 1 ? "y" : "ies"} not cited in the last ${usage.days} days`,
    "  (candidates for moving down to notes/ — the owner decides)",
    "",
  ];
  for (const e of usage.unused) lines.push(`- ${e.id} [${e.section}] ${e.head}`);
  return lines.join("\n");
}
