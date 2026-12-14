import { motion, useReducedMotion } from "motion/react";
import { ArrowLeft, Maximize2, Minimize2, Minus, X } from "lucide-react";
import { useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { appFor } from "@/lib/apps-meta";
import { useT } from "@/lib/i18n-os";
import { insets, MENUBAR_H } from "@/lib/layout";
import { useOs, WinIdProvider, type Rect, type Snap, type Win } from "@/lib/os";
import { useSettings } from "@/lib/settings";
import { play } from "@/lib/sound";
import { usePortfolio } from "@/hooks/use-portfolio";
import { vfsStore } from "@/lib/vfs";
import { renderApp } from "./registry";

type Dir = "n" | "s" | "e" | "w" | "ne" | "nw" | "se" | "sw";
const HANDLES: { dir: Dir; className: string }[] = [
  { dir: "n", className: "left-3 right-3 top-0 h-1.5 cursor-ns-resize" },
  { dir: "s", className: "bottom-0 left-3 right-3 h-1.5 cursor-ns-resize" },
  { dir: "e", className: "bottom-3 right-0 top-3 w-1.5 cursor-ew-resize" },
  { dir: "w", className: "bottom-3 left-0 top-3 w-1.5 cursor-ew-resize" },
  { dir: "ne", className: "right-0 top-0 h-3 w-3 cursor-nesw-resize" },
  { dir: "nw", className: "left-0 top-0 h-3 w-3 cursor-nwse-resize" },
  { dir: "se", className: "bottom-0 right-0 h-3 w-3 cursor-nwse-resize" },
  { dir: "sw", className: "bottom-0 left-0 h-3 w-3 cursor-nesw-resize" },
];

const light =
  "flex h-3.5 w-3.5 items-center justify-center rounded-full text-black/0 transition-colors group-hover/lights:text-black/60";

export function SnapPreview({ snap }: { snap: Snap | "max" | null }) {
  const s = useSettings();
  if (!snap) return null;
  const ins = insets(s);
  const style =
    snap === "max"
      ? { left: ins.left + 6, right: ins.right + 6, top: ins.top + 4, bottom: ins.bottom }
      : snap === "left"
        ? {
            left: ins.left + 6,
            width: `calc((100% - ${ins.left + ins.right + 18}px) / 2)`,
            top: ins.top + 4,
            bottom: ins.bottom,
          }
        : {
            right: ins.right + 6,
            width: `calc((100% - ${ins.left + ins.right + 18}px) / 2)`,
            top: ins.top + 4,
            bottom: ins.bottom,
          };
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      style={style}
      className="pointer-events-none fixed z-[39] rounded-2xl border border-primary/70 bg-primary/20 backdrop-blur-sm"
    />
  );
}

export function WindowFrame({
  win,
  mobile,
  onSnapPreview,
}: {
  win: Win;
  mobile: boolean;
  onSnapPreview: (s: Snap | "max" | null) => void;
}) {
  const os = useOs();
  const t = useT();
  const s = useSettings();
  const { projects } = usePortfolio();
  const reduce = useReducedMotion() || s.motion === "reduced";
  const ref = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState(false);
  const active = os.activeId === win.id;
  const meta = appFor(win.app);
  const Icon = meta.icon;
  const project =
    win.app === "project" ? projects.find((p) => p.id === win.props.projectId) : undefined;
  const node = win.props.nodeId ? vfsStore.get()[win.props.nodeId] : undefined;
  const title =
    win.title ??
    project?.title ??
    (node && ["textedit", "code"].includes(win.app) ? node.name : t(meta.name[0], meta.name[1]));

  const clamp = (r: Rect): Rect => {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const w = Math.min(Math.max(r.w, meta.size.minW), vw);
    const h = Math.min(Math.max(r.h, meta.size.minH), vh - MENUBAR_H);
    return {
      w,
      h,
      x: Math.min(Math.max(r.x, 90 - w), vw - 90),
      y: Math.min(Math.max(r.y, MENUBAR_H), vh - 48),
    };
  };
  const paint = (r: Rect) => {
    const el = ref.current;
    if (!el) return;
    el.style.left = `${r.x}px`;
    el.style.top = `${r.y}px`;
    el.style.width = `${r.w}px`;
    el.style.height = `${r.h}px`;
  };

  const startDrag = (e: ReactPointerEvent<HTMLDivElement>) => {
    os.focus(win.id);
    if (mobile || e.button !== 0) return;
    if (e.target instanceof Element && e.target.closest("button")) return;
    // Dragging a maximized or snapped window restores its size under the pointer.
    const base =
      win.maximized || win.snap
        ? { ...win.rect, x: e.clientX - win.rect.w / 2, y: e.clientY - 16 }
        : win.rect;
    if (win.maximized || win.snap) {
      os.setRect(win.id, clamp(base));
      paint(clamp(base));
    }
    const start = { px: e.clientX, py: e.clientY, ...clamp(base) };
    let last = clamp(base);
    let pendingSnap: Snap | "max" | null = null;
    setDragging(true);
    const move = (ev: PointerEvent) => {
      last = clamp({
        ...start,
        x: start.x + ev.clientX - start.px,
        y: start.y + ev.clientY - start.py,
      });
      paint(last);
      if (s.snap) {
        pendingSnap =
          ev.clientY <= MENUBAR_H + 2
            ? "max"
            : ev.clientX <= 3
              ? "left"
              : ev.clientX >= window.innerWidth - 4
                ? "right"
                : null;
        onSnapPreview(pendingSnap);
      }
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      setDragging(false);
      onSnapPreview(null);
      if (pendingSnap) {
        os.setRect(win.id, last);
        os.snapTo(win.id, pendingSnap);
      } else os.setRect(win.id, last);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };

  const startResize = (dir: Dir) => (e: ReactPointerEvent<HTMLDivElement>) => {
    if (mobile || win.maximized || win.snap || e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    os.focus(win.id);
    const start = { px: e.clientX, py: e.clientY, ...win.rect };
    let last = win.rect;
    const move = (ev: PointerEvent) => {
      const dx = ev.clientX - start.px;
      const dy = ev.clientY - start.py;
      let { x, y, w, h } = start;
      if (dir.includes("e")) w = Math.max(meta.size.minW, start.w + dx);
      if (dir.includes("s")) h = Math.max(meta.size.minH, start.h + dy);
      if (dir.includes("w")) {
        w = Math.max(meta.size.minW, start.w - dx);
        x = start.x + start.w - w;
      }
      if (dir.includes("n")) {
        h = Math.max(meta.size.minH, start.h - dy);
        y = start.y + start.h - h;
      }
      last = clamp({ x, y, w, h });
      paint(last);
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      os.setRect(win.id, last);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };

  const act = (fn: () => void, sound: "close" | "tick" | "pop") => () => {
    if (s.uiSounds) play(sound);
    fn();
  };

  const ins = insets(s);
  const half = `calc((100% - ${ins.left + ins.right + 18}px) / 2)`;
  const geometry = mobile
    ? { top: MENUBAR_H, left: 0, right: 0, bottom: 0 }
    : win.maximized
      ? { top: ins.top + 4, left: ins.left + 6, right: ins.right + 6, bottom: ins.bottom }
      : win.snap === "left"
        ? { top: ins.top + 4, left: ins.left + 6, width: half, bottom: ins.bottom }
        : win.snap === "right"
          ? { top: ins.top + 4, right: ins.right + 6, width: half, bottom: ins.bottom }
          : { left: win.rect.x, top: win.rect.y, width: win.rect.w, height: win.rect.h };

  const fullscreen = win.maximized || win.snap !== null;
  const hideAnim = mobile ? { y: "100%", opacity: 1 } : { opacity: 0, scale: 0.4, y: 420 };

  return (
    <motion.div
      ref={ref}
      role="dialog"
      aria-label={title}
      inert={win.minimized}
      onPointerDown={() => !active && os.focus(win.id)}
      initial={
        reduce ? false : mobile ? { y: "100%", opacity: 1 } : { opacity: 0, scale: 0.86, y: 24 }
      }
      animate={
        win.minimized ? hideAnim : mobile ? { y: 0, opacity: 1 } : { opacity: 1, scale: 1, y: 0 }
      }
      exit={mobile ? { y: "100%" } : { opacity: 0, scale: 0.9, y: 10 }}
      transition={{ type: "spring", stiffness: 340, damping: 30, mass: 0.8 }}
      style={{
        ...geometry,
        zIndex: os.zOf(win.id),
        pointerEvents: win.minimized ? "none" : "auto",
        transformOrigin: "50% 100%",
        willChange: dragging ? "left, top" : undefined,
      }}
      className={`fixed flex flex-col overflow-hidden border bg-card ${mobile ? "" : "rounded-2xl"} ${active ? "border-foreground/20 shadow-lift" : "border-border shadow-lg"} ${fullscreen && !mobile ? "transition-[left,top,width,height] duration-200" : ""}`}
    >
      <div
        onPointerDown={startDrag}
        onDoubleClick={() => !mobile && os.toggleMax(win.id)}
        className={`glass-strong relative flex h-11 shrink-0 select-none items-center gap-3 rounded-none border-0 border-b border-border px-3.5 ${mobile ? "" : "cursor-grab active:cursor-grabbing"} ${active ? "" : "opacity-80"}`}
      >
        {mobile ? (
          <button
            type="button"
            onClick={act(() => os.close(win.id), "close")}
            aria-label={t("Retour", "Back")}
            className="flex h-8 items-center gap-1 rounded-full pr-2 text-primary"
          >
            <ArrowLeft className="h-5 w-5" />
            <span className="text-sm font-semibold">{t("Retour", "Back")}</span>
          </button>
        ) : (
          <div className="group/lights flex items-center gap-2">
            <button
              type="button"
              onClick={act(() => os.close(win.id), "close")}
              aria-label={t("Fermer", "Close")}
              className={`${light} bg-[#ff5f57]`}
            >
              <X className="h-2.5 w-2.5" strokeWidth={3} />
            </button>
            <button
              type="button"
              onClick={act(() => os.minimize(win.id), "tick")}
              aria-label={t("Reduire", "Minimize")}
              className={`${light} bg-[#febc2e]`}
            >
              <Minus className="h-2.5 w-2.5" strokeWidth={3} />
            </button>
            <button
              type="button"
              onClick={act(() => os.toggleMax(win.id), "pop")}
              aria-label={t("Agrandir", "Maximize")}
              className={`${light} bg-[#28c840]`}
            >
              {win.maximized ? (
                <Minimize2 className="h-2.5 w-2.5" strokeWidth={3} />
              ) : (
                <Maximize2 className="h-2.5 w-2.5" strokeWidth={3} />
              )}
            </button>
          </div>
        )}
        <div
          className={`pointer-events-none flex min-w-0 items-center gap-2 ${mobile ? "ml-auto" : "absolute inset-x-24 justify-center"}`}
        >
          <Icon
            className={`h-4 w-4 shrink-0 ${active ? "text-primary" : "text-muted-foreground"}`}
          />
          <span
            className={`truncate text-sm font-semibold ${active ? "text-foreground" : "text-muted-foreground"}`}
          >
            {title}
          </span>
        </div>
      </div>
      <div
        data-os-body
        className="@container relative min-h-0 flex-1 overflow-auto overscroll-contain bg-background"
      >
        <WinIdProvider value={win.id}>{renderApp(win)}</WinIdProvider>
      </div>
      {!mobile &&
        !fullscreen &&
        HANDLES.map((h) => (
          <div
            key={h.dir}
            onPointerDown={startResize(h.dir)}
            className={`absolute z-10 touch-none ${h.className}`}
          />
        ))}
    </motion.div>
  );
}
