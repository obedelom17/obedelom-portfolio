import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { APPS_BY_ID, appFor, appForExtension } from "./apps-meta";
import { insets } from "./layout";
import { settingsStore } from "./settings";
import { APP_MIME, PROJECT_MIME, extOf, kindOf, type VNode } from "./vfs";

export { MENUBAR_H } from "./layout";
export type AppId = string;
export type WinProps = {
  projectId?: string;
  nodeId?: string;
  panel?: string;
  url?: string;
  dir?: string;
  query?: string;
};
export type Rect = { x: number; y: number; w: number; h: number };
export type Snap = "left" | "right" | null;
export type Win = {
  id: string;
  app: AppId;
  props: WinProps;
  rect: Rect;
  minimized: boolean;
  maximized: boolean;
  snap: Snap;
  title: string | null;
  openedAt: number;
};

type OpenOptions = { key?: string; fresh?: boolean };

type OsState = {
  wins: Win[];
  order: string[];
  activeId: string | null;
  open: (app: AppId, props?: WinProps, options?: OpenOptions) => string;
  openNode: (node: VNode) => void;
  focus: (id: string) => void;
  close: (id: string) => void;
  closeApp: (app: AppId) => void;
  closeAll: () => void;
  minimize: (id: string) => void;
  minimizeAll: () => void;
  toggleMax: (id: string) => void;
  snapTo: (id: string, side: Snap | "max") => void;
  setRect: (id: string, rect: Rect) => void;
  setProps: (id: string, props: WinProps) => void;
  setTitle: (id: string, title: string | null) => void;
  zOf: (id: string) => number;
  isOpen: (app: AppId) => boolean;
  winsOf: (app: AppId) => Win[];
};

const OsContext = createContext<OsState | null>(null);
const WinIdContext = createContext<string | null>(null);

export const WinIdProvider = WinIdContext.Provider;

function initialRect(app: AppId, index: number): Rect {
  const size = appFor(app).size;
  const vw = typeof window === "undefined" ? 1280 : window.innerWidth;
  const vh = typeof window === "undefined" ? 800 : window.innerHeight;
  const ins = insets(settingsStore.get());
  const w = Math.min(size.w, vw - ins.left - ins.right - 32);
  const h = Math.min(size.h, vh - ins.top - ins.bottom - 16);
  const shift = (index % 6) * 28 - 56;
  const x = Math.max(ins.left + 8, Math.round((vw - w) / 2 + shift));
  const y = Math.max(ins.top + 8, Math.round((vh - h) / 2 + shift - 20));
  return { x, y, w, h };
}

export function OsProvider({ children }: { children: ReactNode }) {
  const [wins, setWins] = useState<Win[]>([]);
  const [order, setOrder] = useState<string[]>([]);
  const seq = useRef(1);

  const raise = useCallback(
    (id: string) => setOrder((o) => [...o.filter((x) => x !== id), id]),
    [],
  );

  const open = useCallback(
    (app: AppId, props: WinProps = {}, options: OpenOptions = {}) => {
      const meta = appFor(app);
      const id =
        app === "project"
          ? `project:${props.projectId ?? ""}`
          : options.key
            ? `${app}:${options.key}`
            : meta.singleton && !options.fresh
              ? app
              : `${app}:${seq.current++}`;
      setWins((current) => {
        const existing = current.find((w) => w.id === id);
        if (existing)
          return current.map((w) =>
            w.id === id ? { ...w, minimized: false, props: { ...w.props, ...props } } : w,
          );
        const win: Win = {
          id,
          app,
          props,
          rect: initialRect(app, current.length),
          minimized: false,
          maximized: false,
          snap: null,
          title: null,
          openedAt: Date.now(),
        };
        return [...current, win];
      });
      raise(id);
      return id;
    },
    [raise],
  );

  const openNode = useCallback(
    (node: VNode) => {
      const kind = kindOf(node);
      const key = node.id;
      if (kind === "folder")
        return void open("files", { dir: node.id }, { fresh: false, key: `dir-${node.id}` });
      if (kind === "app") return void open(String(node.meta?.["app"] ?? "about"));
      if (kind === "project")
        return void open("project", { projectId: String(node.meta?.["projectId"] ?? "") });
      if (node.meta?.["app"]) return void open(String(node.meta["app"]));
      if (kind === "image") return void open("photos", { nodeId: node.id });
      if (kind === "audio") return void open("music", { nodeId: node.id });
      if (kind === "video") return void open("media", { nodeId: node.id }, { key });
      if (kind === "pdf") return void open("browser", { nodeId: node.id }, { key });
      if (kind === "code") return void open("code", { nodeId: node.id }, { key });
      const viaExt = appForExtension(extOf(node.name));
      open(viaExt && viaExt !== "project" ? viaExt : "textedit", { nodeId: node.id }, { key });
    },
    [open],
  );

  const focus = useCallback(
    (id: string) => {
      setWins((c) => c.map((w) => (w.id === id && w.minimized ? { ...w, minimized: false } : w)));
      raise(id);
    },
    [raise],
  );
  const close = useCallback((id: string) => {
    setWins((c) => c.filter((w) => w.id !== id));
    setOrder((o) => o.filter((x) => x !== id));
  }, []);
  const closeApp = useCallback((app: AppId) => {
    setWins((c) => {
      const gone = new Set(c.filter((w) => w.app === app).map((w) => w.id));
      setOrder((o) => o.filter((x) => !gone.has(x)));
      return c.filter((w) => w.app !== app);
    });
  }, []);
  const closeAll = useCallback(() => {
    setWins([]);
    setOrder([]);
  }, []);
  const patch = useCallback(
    (id: string, p: Partial<Win>) =>
      setWins((c) => c.map((w) => (w.id === id ? { ...w, ...p } : w))),
    [],
  );

  const value = useMemo<OsState>(() => {
    const visible = new Set(wins.filter((w) => !w.minimized).map((w) => w.id));
    const activeId = [...order].reverse().find((id) => visible.has(id)) ?? null;
    return {
      wins,
      order,
      activeId,
      open,
      openNode,
      focus,
      close,
      closeApp,
      closeAll,
      minimize: (id) => patch(id, { minimized: true }),
      minimizeAll: () => setWins((c) => c.map((w) => ({ ...w, minimized: true }))),
      toggleMax: (id) =>
        setWins((c) =>
          c.map((w) => (w.id === id ? { ...w, maximized: !w.maximized, snap: null } : w)),
        ),
      snapTo: (id, side) =>
        side === "max"
          ? patch(id, { maximized: true, snap: null })
          : patch(id, { snap: side, maximized: false }),
      setRect: (id, rect) => patch(id, { rect, snap: null, maximized: false }),
      setProps: (id, props) =>
        setWins((c) => c.map((w) => (w.id === id ? { ...w, props: { ...w.props, ...props } } : w))),
      setTitle: (id, title) => patch(id, { title }),
      zOf: (id) => order.indexOf(id) + 1,
      isOpen: (app) =>
        wins.some((w) =>
          app === "projects" ? w.app === "projects" || w.app === "project" : w.app === app,
        ),
      winsOf: (app) => wins.filter((w) => w.app === app),
    };
  }, [wins, order, open, openNode, focus, close, closeApp, closeAll, patch]);

  return <OsContext.Provider value={value}>{children}</OsContext.Provider>;
}

export function useOs(): OsState {
  const ctx = useContext(OsContext);
  if (!ctx) throw new Error("useOs must be used inside OsProvider");
  return ctx;
}

/** The window the calling app lives in: lets an app set its own title or close itself. */
export function useWin() {
  const id = useContext(WinIdContext);
  const os = useOs();
  const win = os.wins.find((w) => w.id === id);
  return useMemo(
    () => ({
      id: id ?? "",
      props: win?.props ?? {},
      setTitle: (title: string | null) => {
        if (id) os.setTitle(id, title);
      },
      close: () => {
        if (id) os.close(id);
      },
    }),
    [id, win?.props, os],
  );
}

/** True when the window is the one in front, for apps that listen to the keyboard. */
export function useIsActive(): boolean {
  const id = useContext(WinIdContext);
  return useOs().activeId === id;
}

export { APPS_BY_ID, APP_MIME, PROJECT_MIME };
