import { act } from "react";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("@/hooks/use-portfolio", () => ({
  usePortfolio: () => ({ projects: [], internships: [], certifications: [] }),
}));
vi.mock("@/components/fx/sound-fx", () => ({ SoundFx: () => null }));

import { AppProvider } from "@/lib/app-context";
import { Shell } from "@/components/os/shell";

const wait = (ms: number) => act(async () => void (await new Promise((r) => setTimeout(r, ms))));
const key = (init: KeyboardEventInit) =>
  act(
    async () => void window.dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, ...init })),
  );

beforeAll(() => {
  class RO {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  Object.assign(globalThis, {
    ResizeObserver: RO,
    IntersectionObserver: RO,
    IS_REACT_ACT_ENVIRONMENT: true,
  });
  HTMLCanvasElement.prototype.getContext = (() => null) as never;
});

describe("ObedOS shell", () => {
  it("boots, unlocks, opens overlays and windows without errors", async () => {
    const errors: string[] = [];
    const spy = vi
      .spyOn(console, "error")
      .mockImplementation((...a) => errors.push(a.map(String).join(" ")));
    const host = document.createElement("div");
    document.body.appendChild(host);
    const root = createRoot(host);
    await act(async () => {
      root.render(
        <QueryClientProvider client={new QueryClient()}>
          <AppProvider>
            <Shell />
          </AppProvider>
        </QueryClientProvider>,
      );
    });
    expect(document.body.textContent).toContain("ObedOS");

    await wait(2600); // boot screen finishes
    const enter = [...document.querySelectorAll("button")].find((b) =>
      /Entrer|Enter/.test(b.textContent ?? ""),
    );
    expect(enter).toBeTruthy();
    await act(async () => enter!.click());
    await wait(500);
    expect(document.querySelector("nav[aria-label='Dock']")).toBeTruthy();
    expect(document.querySelector("header")).toBeTruthy();

    // the welcome window opens by itself on a large screen
    expect(document.querySelector("[role='dialog']")).toBeTruthy();

    for (const init of [
      { key: "k", ctrlKey: true },
      { key: "Escape" },
      { key: "F3" },
      { key: "Escape" },
      { key: "F4" },
      { key: "Escape" },
    ]) {
      await key(init);
      await wait(120);
    }
    // open the control and notification panels from the menu bar
    for (const label of [/Control|controle/i, /Notifications/i]) {
      const btn = [...document.querySelectorAll("header button")].find((b) =>
        label.test(b.getAttribute("aria-label") ?? ""),
      );
      expect(btn).toBeTruthy();
      await act(async () => (btn as HTMLButtonElement).click());
      await wait(150);
      await key({ key: "Escape" });
    }
    await act(async () => root.unmount());
    spy.mockRestore();
    expect(errors.filter((e) => /Error:|Cannot read|is not a function|undefined/.test(e))).toEqual(
      [],
    );
  }, 20000);
});
