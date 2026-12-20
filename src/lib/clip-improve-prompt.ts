import type { Clip } from "@/types";

/** Where the snippet list lives on disk (src-tauri/src/clips/store.rs). */
export const CLIPS_FILE_PATH = "~/.workhub/clips.json";

/**
 * Prompt for an AI session asking it to improve one clip. The values come
 * from the Clips tab as currently shown, so they may include edits that have
 * not been saved to `clips.json` yet — the prompt says so, and tells the
 * receiving session to identify the clip by id before proposing anything.
 * Japanese on purpose: this goes to the owner's agent sessions, and agent
 * prompts are not translated (see .claude/rules/ui-i18n.md).
 */
export function buildClipImprovePrompt(clip: Clip): string {
  return `以下のクリップの改善を手伝ってください。

- クリップID: ${clip.id}
- ファイル: ${CLIPS_FILE_PATH}

現在のラベル:
${clip.label || "(空欄)"}

現在のテキスト:
${clip.text || "(空欄)"}

指示:
1. ${CLIPS_FILE_PATH} を読み、上記IDのクリップを特定してください。対象はそのクリップだけです。
2. ラベルとテキストの改善案を作り、まず改善案を示してください。ファイルはまだ更新しないでください。
3. オーナーの確認が取れたら、そのクリップだけを改善後の内容に更新して ${CLIPS_FILE_PATH} に保存してください。他のクリップは変更しないでください。

注意: 上記のラベルとテキストは workhub のクリップタブで表示されている現在の値です。未保存の編集が含まれている場合があり、その場合はファイル側の内容と異なることがあります。そのときは、画面上の値を基準に改善案を作り、確認の際にファイル側と食い違う旨を伝えてください。`;
}
