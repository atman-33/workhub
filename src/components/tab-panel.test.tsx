// @vitest-environment happy-dom
import { act, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { TabPanel } from "./tab-panel";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let mounts = 0;

function Child() {
  // Captured once per mount, so a remount is observable as a new number.
  const [mount] = useState(() => ++mounts);
  return <div data-testid="child" data-mount={mount} />;
}

describe("TabPanel", () => {
  let host: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    host = document.createElement("div");
    document.body.append(host);
    root = createRoot(host);
    mounts = 0;
  });

  afterEach(() => {
    act(() => root.unmount());
    host.remove();
  });

  const render = (tab: string, lazy: boolean) => {
    act(() =>
      root.render(
        <TabPanel id="docs" tab={tab} lazy={lazy}>
          <Child />
        </TabPanel>,
      ),
    );
  };

  const panel = () => host.firstElementChild as HTMLElement;
  const child = () => host.querySelector("[data-testid=child]") as HTMLElement | null;

  it("does not mount a lazy panel's children while another tab is active", () => {
    render("tasks", true);
    expect(child()).toBeNull();
  });

  it("mounts a lazy panel's children when its tab becomes active", () => {
    render("tasks", true);
    render("docs", true);
    expect(child()).not.toBeNull();
    // The first visit mounts inside a visible wrapper, not a hidden one.
    expect(panel().className).not.toContain("hidden");
  });

  it("keeps a lazy panel's children mounted after switching away and back", () => {
    render("docs", true);
    expect(child()?.dataset.mount).toBe("1");

    render("tasks", true);
    expect(panel().className).toContain("hidden");
    expect(child()?.dataset.mount).toBe("1");

    render("docs", true);
    expect(child()?.dataset.mount).toBe("1");
  });

  it("mounts a non-lazy panel's children while inactive", () => {
    render("tasks", false);
    expect(child()).not.toBeNull();
    expect(panel().className).toContain("hidden");
  });
});
