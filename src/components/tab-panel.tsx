import { useState, type JSX, type ReactNode } from "react";
import { ErrorBoundary } from "@/components/error-boundary";
import { cn } from "@/lib/utils";

/**
 * One tab's slot in the shell.
 *
 * Every tab is mounted at once and the inactive ones are hidden with CSS,
 * so that switching back to a tab does not throw away its scroll position,
 * its unsaved edits or its watchers. The cost is that a hidden tab still
 * renders — and before this had a boundary, an exception in one of them
 * unmounted the entire app, blanking the window over a view the user could
 * not even see (T-0254). The boundary is inside the hiding wrapper so a
 * failed tab reports itself where that tab lives, and the others carry on.
 *
 * `lazy` defers the first mount until the tab is first shown. Some views hand
 * their pane widths to `react-resizable-panels`, which discards the saved
 * layout for a group mounted at zero width and then writes the default over
 * it — deferring the mount keeps those saved widths (T-1629).
 */
export function TabPanel({
  id,
  tab,
  lazy = false,
  children,
}: {
  id: string;
  tab: string;
  lazy?: boolean;
  children: ReactNode;
}): JSX.Element {
  const [mounted, setMounted] = useState(!lazy);
  // Adjusting state during render: the first visit mounts the children in the
  // same pass, while the wrapper is already visible.
  if (!mounted && tab === id) setMounted(true);
  return (
    <div className={cn("h-full", tab !== id && "hidden")}>
      <ErrorBoundary label={id}>{mounted ? children : null}</ErrorBoundary>
    </div>
  );
}
