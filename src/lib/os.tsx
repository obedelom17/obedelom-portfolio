import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export type AppId =
  | "about"
  | "projects"
  | "project"
  | "education"
  | "internships"
  | "skills"
  | "certifications"
  | "terminal"
  | "contact"
  | "cv"
  | "settings";
export type Wallpaper = "forest" | "paper" | "aurora";
export type WinProps = { projectId?: string; certIndex?: number };
export type Rect = { x: number; y: number; w: number; h: number };
export type Win = {
  id: string;
  app: AppId;
  props: WinProps;
  rect: Rect;
  minimized: boolean;
  maximized: boolean;
};

export const WALLPAPERS: Wallpaper[] = ["forest", "paper", "aurora"];
export const MENUBAR_H = 36;
export const DOCK_SPACE = 96;

/** Default and minimum window sizes per application. */
export const SIZES: Record<AppId, { w: number; h: number; minW: number; minH: number }> = {
  about: { w: 800, h: 580, minW: 420, minH: 360 },
  projects: { w: 1000, h: 640, minW: 460, minH: 380 },
  project: { w: 1020, h: 660, minW: 460, minH: 380 },
  education: { w: 920, h: 640, minW: 420, minH: 360 },
  internships: { w: 940, h: 660, minW: 420, minH: 360 },
  skills: { w: 980, h: 640, minW: 420, minH: 380 },
  certifications: { w: 940, h: 620, minW: 420, minH: 360 },
  terminal: { w: 660, h: 430, minW: 360, minH: 260 },
  contact: { w: 920, h: 640, minW: 420, minH: 420 },
  cv: { w: 820, h: 680, minW: 380, minH: 360 },
  settings: { w: 540, h: 520, minW: 360, minH: 360 },
};

type OsState = {
  wins: Win[];
  order: string[];
  activeId: string | null;
  wallpaper: Wallpaper;
  open: (app: AppId, props?: WinProps) => void;
  focus: (id: string) => void;
  close: (id: string) => void;
  closeAll: () => void;
  minimize: (id: string) => void;
  toggleMax: (id: string) => void;
  setRect: (id: string, rect: Rect) => void;
  setProps: (id: string, props: WinProps) => void;
  setWallpaper: (w: Wallpaper) => void;
  cycleWallpaper: () => void;
  zOf: (id: string) => number;
  isOpen: (app: AppId) => boolean;
};

const OsContext = createContext<OsState | null>(null);

const winId = (app: AppId, props: WinProps) =>
  app === "project" ? `project:${props.projectId ?? ""}` : app;

function initialRect(app: AppId, index: number): Rect {
  const size = SIZES[app];
  const vw = typeof window === "undefined" ? 1280 : window.innerWidth;
  const vh = typeof window === "undefined" ? 800 : window.innerHeight;
  const w = Math.min(size.w, vw - 48);
  const h = Math.min(size.h, vh - MENUBAR_H - DOCK_SPACE - 8);
  const shift = (index % 6) * 30 - 60;
  const x = Math.max(8, Math.round((vw - w) / 2 + shift + 40));
  const y = Math.max(MENUBAR_H + 8, Math.round((vh - h) / 2 + shift - 24));
  return { x, y, w, h };
}

export function OsProvider({ children }: { children: ReactNode }) {
  const [wins, setWins] = useState<Win[]>([]);
  const [order, setOrder] = useState<string[]>([]);
  const [wallpaper, setWallpaperState] = useState<Wallpaper>("forest");

  // The saved wallpaper is read after hydration so server and first client render agree.
  useEffect(() => {
    const saved = localStorage.getItem("wallpaper");
    if (saved === "forest" || saved === "paper" || saved === "aurora") setWallpaperState(saved);
  }, []);

  const setWallpaper = useCallback((w: Wallpaper) => {
    setWallpaperState(w);
    localStorage.setItem("wallpaper", w);
  }, []);

  const cycleWallpaper = useCallback(() => {
    setWallpaperState((current) => {
      const next = WALLPAPERS[(WALLPAPERS.indexOf(current) + 1) % WALLPAPERS.length] ?? "forest";
      localStorage.setItem("wallpaper", next);
      return next;
    });
  }, []);

  const raise = useCallback(
    (id: string) => setOrder((o) => [...o.filter((x) => x !== id), id]),
    [],
  );

  const open = useCallback(
    (app: AppId, props: WinProps = {}) => {
      const id = winId(app, props);
      setWins((current) => {
        const existing = current.find((w) => w.id === id);
        if (existing)
          return current.map((w) =>
            w.id === id ? { ...w, minimized: false, props: { ...w.props, ...props } } : w,
          );
        return [
          ...current,
          {
            id,
            app,
            props,
            rect: initialRect(app, current.length),
            minimized: false,
            maximized: false,
          },
        ];
      });
      raise(id);
    },
    [raise],
  );

  const close = useCallback((id: string) => {
    setWins((current) => current.filter((w) => w.id !== id));
    setOrder((o) => o.filter((x) => x !== id));
  }, []);

  const closeAll = useCallback(() => {
    setWins([]);
    setOrder([]);
  }, []);

  const minimize = useCallback(
    (id: string) => setWins((c) => c.map((w) => (w.id === id ? { ...w, minimized: true } : w))),
    [],
  );
  const toggleMax = useCallback(
    (id: string) =>
      setWins((c) => c.map((w) => (w.id === id ? { ...w, maximized: !w.maximized } : w))),
    [],
  );
  const setRect = useCallback(
    (id: string, rect: Rect) => setWins((c) => c.map((w) => (w.id === id ? { ...w, rect } : w))),
    [],
  );
  const setProps = useCallback(
    (id: string, props: WinProps) =>
      setWins((c) => c.map((w) => (w.id === id ? { ...w, props: { ...w.props, ...props } } : w))),
    [],
  );

  const focus = useCallback(
    (id: string) => {
      setWins((c) => c.map((w) => (w.id === id && w.minimized ? { ...w, minimized: false } : w)));
      raise(id);
    },
    [raise],
  );

  const value = useMemo<OsState>(() => {
    const visible = new Set(wins.filter((w) => !w.minimized).map((w) => w.id));
    const activeId = [...order].reverse().find((id) => visible.has(id)) ?? null;
    return {
      wins,
      order,
      activeId,
      wallpaper,
      open,
      focus,
      close,
      closeAll,
      minimize,
      toggleMax,
      setRect,
      setProps,
      setWallpaper,
      cycleWallpaper,
      // Stacking is the focus rank, so windows always stay below the menu bar and dialogs.
      zOf: (id) => order.indexOf(id) + 1,
      isOpen: (app) =>
        wins.some((w) =>
          app === "projects" ? w.app === "projects" || w.app === "project" : w.app === app,
        ),
    };
  }, [
    wins,
    order,
    wallpaper,
    open,
    focus,
    close,
    closeAll,
    minimize,
    toggleMax,
    setRect,
    setProps,
    setWallpaper,
    cycleWallpaper,
  ]);

  return <OsContext.Provider value={value}>{children}</OsContext.Provider>;
}

export function useOs(): OsState {
  const ctx = useContext(OsContext);
  if (!ctx) throw new Error("useOs must be used inside OsProvider");
  return ctx;
}
