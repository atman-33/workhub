/** English strings for the Clips tab and the clips popup window (T-0423). */
export const clipsEn = {
  "clips.header.title": "Clips",
  "clips.header.subtitle": "Snippets you can paste into any app without leaving the keyboard",

  "clips.settings.enable": "Enable the picker",
  "clips.settings.gesture": "Gesture",
  "clips.settings.gesture.ctrlDouble": "Double-tap Ctrl",
  "clips.settings.gesture.shiftDouble": "Double-tap Shift",
  "clips.settings.gesture.off": "Off",
  "clips.settings.hint":
    "Tap the modifier twice on its own — a tap that is part of a shortcut (Ctrl+C and friends) never opens the picker. Alt is reserved for the ink overlay.",

  "clips.list.addSnippet": "Add snippet",
  "clips.list.save": "Save",
  "clips.list.saving": "Saving…",
  "clips.list.unsavedChanges": "Unsaved changes",
  "clips.list.loading": "Loading…",
  "clips.list.empty":
    "No snippets yet. Add the phrases you retype the most — addresses, boilerplate replies, commands — then double-tap Ctrl anywhere to paste one.",

  "clips.item.dragToReorder": "Drag to reorder",
  "clips.item.labelPlaceholder": "Label (optional — the first line is used when empty)",
  "clips.item.textPlaceholder": "Text to paste",
  "clips.item.deleteAria": "Delete snippet",
  "clips.item.copyImprovePrompt": "Copy improvement prompt",

  "clips.reload.confirmTitle": "Discard unsaved changes?",
  "clips.reload.confirmMessage":
    "Reloading re-reads ~/.workhub/clips.json and discards your unsaved edits to the snippet list. Continue?",
  "clips.reload.confirmAction": "Discard and reload",

  "clips.popup.title": "Clips",
  "clips.popup.hint": "↑↓ select · Enter paste · Ctrl+1-9 quick · Esc close",
  "clips.popup.closeAria": "Close",
  "clips.popup.filterPlaceholder": "Filter…",
  "clips.popup.emptyNone": "No snippets yet — add them in the workhub Clips tab.",
  "clips.popup.emptyFiltered": "No snippet matches the filter.",
  "clips.popup.emptyLabel": "(empty)",
  "clips.popup.windowTitle": "workhub — clips",
} as const;
