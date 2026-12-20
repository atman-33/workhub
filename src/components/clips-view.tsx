// Clips tab: the snippet list behind the clibor-style picker (double-tap Ctrl
// anywhere in Windows to pop it up and paste into the app you were typing in).
// Snippets live in `~/.workhub/clips.json` (src-tauri/src/clips/store.rs); the
// gesture settings live in the app config alongside the other input features.
//
// The gesture toggle sits here rather than in the Settings dialog because
// this list is configured rarely and in one sitting — keeping the switch next
// to the thing it switches on saves hunting for it in two places.
import { useCallback, useEffect, useState } from "react";
import {
  closestCenter,
  DndContext,
  type DragEndEvent,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { restrictToVerticalAxis } from "@dnd-kit/modifiers";
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { ClipboardList, GripVertical, Plus, RefreshCw, Trash2 } from "lucide-react";
import { writeText } from "@tauri-apps/plugin-clipboard-manager";
import { CopyPromptButton } from "@/components/copy-prompt-button";
import { ConfirmDialog } from "@/components/graph/confirm-dialog";
import { Button } from "@/components/ui/button";
import { Hint } from "@/components/ui/hint";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api";
import { buildClipImprovePrompt } from "@/lib/clip-improve-prompt";
import { configStore, useConfig } from "@/lib/use-config";
import { useT, type MessageKey } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type { Clip, Config } from "@/types";

const GESTURES: { value: string; labelKey: MessageKey }[] = [
  { value: "ctrl-double", labelKey: "clips.settings.gesture.ctrlDouble" },
  { value: "shift-double", labelKey: "clips.settings.gesture.shiftDouble" },
  { value: "off", labelKey: "clips.settings.gesture.off" },
];

function newClip(): Clip {
  return { id: `c${Date.now().toString(36)}`, label: "", text: "" };
}

function SortableClip({
  clip,
  index,
  onPatch,
  onDelete,
}: {
  clip: Clip;
  index: number;
  onPatch: (id: string, patch: Partial<Clip>) => void;
  onDelete: (id: string) => void;
}) {
  const t = useT();
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: clip.id });

  return (
    <li
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
        zIndex: isDragging ? 1000 : 0,
        opacity: isDragging ? 0.5 : 1,
      }}
      className={cn(
        "flex items-start gap-2 rounded-md border p-2",
        isDragging && "ring-2 ring-primary/50",
      )}
      {...attributes}
    >
      <button
        type="button"
        className={cn(
          "mt-1 text-muted-foreground hover:text-foreground",
          isDragging ? "cursor-grabbing" : "cursor-grab",
        )}
        {...listeners}
      >
        <GripVertical className="size-4" />
        <span className="sr-only">{t("clips.item.dragToReorder")}</span>
      </button>
      <span className="mt-1.5 w-4 shrink-0 text-[11px] text-muted-foreground">
        {index + 1}
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <Input
          value={clip.label}
          onChange={(e) => onPatch(clip.id, { label: e.target.value })}
          placeholder={t("clips.item.labelPlaceholder")}
          className="h-8 text-xs"
        />
        <Textarea
          value={clip.text}
          onChange={(e) => onPatch(clip.id, { text: e.target.value })}
          placeholder={t("clips.item.textPlaceholder")}
          className="min-h-16 text-xs"
        />
      </div>
      <CopyPromptButton
        label={t("clips.item.copyImprovePrompt")}
        size="icon-sm"
        variant="ghost"
        onCopy={async () => {
          await writeText(buildClipImprovePrompt(clip));
        }}
      />
      <Button
        type="button"
        size="icon-sm"
        variant="ghost"
        onClick={() => onDelete(clip.id)}
        aria-label={t("clips.item.deleteAria")}
      >
        <Trash2 className="size-3.5 text-destructive" />
      </Button>
    </li>
  );
}

export function ClipsView() {
  const t = useT();
  const [clips, setClips] = useState<Clip[]>([]);
  const config = useConfig();
  const [loading, setLoading] = useState(true);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [confirmReload, setConfirmReload] = useState(false);
  const [error, setError] = useState("");
  const sensors = useSensors(useSensor(PointerSensor));

  const loadClips = useCallback(async () => {
    const list = await api.clipsList();
    setClips(list);
    setDirty(false);
  }, []);

  useEffect(() => {
    void (async () => {
      try {
        await loadClips();
      } finally {
        setLoading(false);
      }
    })();
  }, [loadClips]);

  /** Re-read `clips.json` so edits made outside the app (an agent session,
   * a text editor) show up without restarting. The tab stays mounted while
   * hidden, so without this the list it holds goes stale — and saving it
   * would overwrite those outside edits. */
  const reload = useCallback(async () => {
    setRefreshing(true);
    setError("");
    try {
      await loadClips();
    } catch (e) {
      setError(String(e));
    } finally {
      setRefreshing(false);
    }
  }, [loadClips]);

  const handleRefresh = () => {
    if (dirty) {
      setConfirmReload(true);
    } else {
      void reload();
    }
  };

  const patch = useCallback((id: string, patch: Partial<Clip>) => {
    setClips((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)));
    setDirty(true);
  }, []);

  const remove = useCallback((id: string) => {
    setClips((prev) => prev.filter((c) => c.id !== id));
    setDirty(true);
  }, []);

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    setClips((prev) => {
      const from = prev.findIndex((c) => c.id === active.id);
      const to = prev.findIndex((c) => c.id === over.id);
      if (from < 0 || to < 0) return prev;
      const next = [...prev];
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      return next;
    });
    setDirty(true);
  };

  const save = async () => {
    setSaving(true);
    setError("");
    try {
      // Empty snippets would show up in the picker as unpickable blanks.
      const kept = clips.filter((c) => c.text.trim() || c.label.trim());
      await api.clipsSave(kept);
      setClips(kept);
      setDirty(false);
    } catch (e) {
      setError(String(e));
    } finally {
      setSaving(false);
    }
  };

  /** Gesture settings save immediately — there is nothing to review. The
   * patch goes onto a fresh read of the config, so a setting another tab
   * saved meanwhile is not reverted. */
  const patchSettings = async (patch: Partial<Config["settings"]>) => {
    try {
      await configStore.patchSettings(patch, { optimistic: true });
    } catch (e) {
      setError(String(e));
    }
  };

  const enabled = config?.settings.clips_enabled ?? true;

  return (
    <div className="flex h-full flex-col gap-3 overflow-hidden p-4">
      <div className="flex shrink-0 items-center gap-2">
        <ClipboardList className="size-4 text-muted-foreground" />
        <h2 className="text-sm font-medium">{t("clips.header.title")}</h2>
        <span className="text-xs text-muted-foreground">{t("clips.header.subtitle")}</span>
      </div>

      <div className="flex shrink-0 flex-wrap items-center gap-3 rounded-md border p-3">
        <Switch
          checked={enabled}
          disabled={!config}
          onCheckedChange={(v) => void patchSettings({ clips_enabled: v })}
        />
        <span className="text-xs">{t("clips.settings.enable")}</span>
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground">{t("clips.settings.gesture")}</span>
          <Select
            value={config?.settings.clips_gesture ?? "ctrl-double"}
            disabled={!config || !enabled}
            onValueChange={(v) => void patchSettings({ clips_gesture: v })}
          >
            <SelectTrigger size="sm" className="w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {GESTURES.map((g) => (
                <SelectItem key={g.value} value={g.value}>
                  {t(g.labelKey)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <p className="text-[11px] text-muted-foreground">{t("clips.settings.hint")}</p>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <Button
          size="xs"
          variant="outline"
          onClick={() => {
            setClips((prev) => [...prev, newClip()]);
            setDirty(true);
          }}
        >
          <Plus className="size-3.5" />
          {t("clips.list.addSnippet")}
        </Button>
        <Hint label={t("common.refresh")} disabled={loading || refreshing || saving}>
          <Button
            size="xs"
            variant="outline"
            disabled={loading || refreshing || saving}
            onClick={handleRefresh}
            aria-label={t("common.refresh")}
          >
            <RefreshCw className={cn("size-3.5", refreshing && "animate-spin")} />
          </Button>
        </Hint>
        <Button size="xs" disabled={!dirty || saving} onClick={() => void save()}>
          {saving ? t("clips.list.saving") : t("common.save")}
        </Button>
        {dirty && (
          <span className="text-[11px] text-muted-foreground">
            {t("clips.list.unsavedChanges")}
          </span>
        )}
        {error && <span className="text-[11px] text-destructive">{error}</span>}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {loading ? (
          <p className="text-sm text-muted-foreground">{t("clips.list.loading")}</p>
        ) : clips.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("clips.list.empty")}</p>
        ) : (
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            modifiers={[restrictToVerticalAxis]}
            onDragEnd={handleDragEnd}
          >
            <SortableContext
              items={clips.map((c) => c.id)}
              strategy={verticalListSortingStrategy}
            >
              <ul className="flex flex-col gap-2">
                {clips.map((clip, index) => (
                  <SortableClip
                    key={clip.id}
                    clip={clip}
                    index={index}
                    onPatch={patch}
                    onDelete={remove}
                  />
                ))}
              </ul>
            </SortableContext>
          </DndContext>
        )}
      </div>

      <ConfirmDialog
        open={confirmReload}
        title={t("clips.reload.confirmTitle")}
        description={t("clips.reload.confirmMessage")}
        confirmLabel={t("clips.reload.confirmAction")}
        destructive
        onConfirm={() => {
          setConfirmReload(false);
          void reload();
        }}
        onClose={() => setConfirmReload(false)}
      />
    </div>
  );
}
