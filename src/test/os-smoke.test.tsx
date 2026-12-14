import { act, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("@/hooks/use-portfolio", () => ({
  usePortfolio: () => ({
    projects: [
      {
        id: "p1",
        title: "Demo",
        description: { fr: "Un projet", en: "A project" },
        features: { fr: ["a"], en: ["a"] },
        stack: ["React"],
        status: "production",
        images: ["/x.webp"],
        videos: ["/api/video/abc?poster=%2Fapi%2Fimg%2Fp"],
        demo: "https://x.dev",
        code: null,
      },
    ],
    internships: [
      {
        id: "i1",
        company: "ACME",
        companyNote: { fr: "", en: "" },
        role: { fr: "Stagiaire", en: "Intern" },
        description: { fr: "d", en: "d" },
        period: { fr: "2026", en: "2026" },
        duration: { fr: "2 mois", en: "2 months" },
        location: { fr: "Lome", en: "Lome" },
        missions: { fr: ["m"], en: ["m"] },
        stack: ["TS"],
        website: null,
        logo: null,
        image: null,
      },
    ],
    certifications: [
      { id: "c1", title: { fr: "Cert", en: "Cert" }, year: "2024", image: "/c.webp" },
    ],
  }),
}));

import { AppProvider } from "@/lib/app-context";
import { APP_LIST } from "@/lib/apps-meta";
import { OsProvider, WinIdProvider, type Win } from "@/lib/os";
import { SystemProvider } from "@/lib/system";
import { hydrateStores } from "@/lib/store";
import { PromptProvider } from "@/components/os/prompt";
import { renderApp } from "@/components/os/registry";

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
  // jsdom has no layout, so unsupported media APIs are simply absent.
});

const client = new QueryClient();
const Providers = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={client}>
    <AppProvider>
      <OsProvider>
        <SystemProvider onRestart={() => {}}>
          <PromptProvider>{children}</PromptProvider>
        </SystemProvider>
      </OsProvider>
    </AppProvider>
  </QueryClientProvider>
);

describe("ObedOS apps", () => {
  it.each(APP_LIST.map((a) => a.id))("renders %s without crashing", async (id) => {
    hydrateStores();
    const win: Win = {
      id,
      app: id,
      props: id === "project" ? { projectId: "p1" } : {},
      rect: { x: 0, y: 0, w: 800, h: 600 },
      minimized: false,
      maximized: false,
      snap: null,
      title: null,
      openedAt: Date.now(),
    };
    const errors: unknown[] = [];
    const spy = vi.spyOn(console, "error").mockImplementation((...args) => errors.push(args));
    const host = document.createElement("div");
    document.body.appendChild(host);
    const root = createRoot(host);
    await act(async () => {
      root.render(
        <Providers>
          <WinIdProvider value={id}>{renderApp(win)}</WinIdProvider>
        </Providers>,
      );
    });
    await act(async () => {
      await new Promise((r) => setTimeout(r, 30));
    });
    expect(host.innerHTML.length).toBeGreaterThan(20);
    await act(async () => root.unmount());
    host.remove();
    spy.mockRestore();
    expect(errors.filter((e) => /Error|Cannot|undefined/.test(String(e)))).toEqual([]);
  });
});
