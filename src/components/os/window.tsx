import { motion, useReducedMotion } from "motion/react";
import { ArrowLeft, Maximize2, Minimize2, Minus, X } from "lucide-react";
import { useRef, type PointerEvent as ReactPointerEvent } from "react";
import { useApp } from "@/lib/app-context";
import { DOCK_SPACE, MENUBAR_H, SIZES, useOs, type Rect, type Win } from "@/lib/os";
import { usePortfolio } from "@/hooks/use-portfolio";
import { play } from "@/lib/sound";
import { APPS, renderApp } from "./registry";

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

const lightClass =
  "flex h-3.5 w-3.5 items-center justify-center rounded-full text-foreground/0 transition-colors group-hover/lights:text-foreground/70";

export function WindowFrame({ win, mobile }: { win: Win; mobile: boolean }) {
  const os = useOs();
  const { t, tr } = useApp();
  const { projects } = usePortfolio();
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const active = os.activeId === win.id;
  const size = SIZES[win.app];
  const Icon = APPS[win.app].icon;
  const project =
    win.app === "project" ? projects.find((p) => p.id === win.props.projectId) : undefined;
  const title = project ? project.title : (t.os.apps[win.app] ?? win.app);
  void tr;

  const clamp = (r: Rect): Rect => {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const w = Math.min(Math.max(r.w, size.minW), vw);
    const h = Math.min(Math.max(r.h, size.minH), vh - MENUBAR_H);
    return {
      w,
      h,
      x: Math.min(Math.max(r.x, 80 - w), vw - 80),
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
    if (mobile || win.maximized || e.button !== 0) return;
    if (e.target instanceof Element && e.target.closest("button")) return;
    const start = { px: e.clientX, py: e.clientY, ...win.rect };
    let last = win.rect;
    const move = (ev: PointerEvent) => {
      last = clamp({
        ...start,
        x: start.x + ev.clientX - start.px,
        y: start.y + ev.clientY - start.py,
      });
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

  const startResize = (dir: Dir) => (e: ReactPointerEvent<HTMLDivElement>) => {
    if (mobile || win.maximized || e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    os.focus(win.id);
    const start = { px: e.clientX, py: e.clientY, ...win.rect };
    let last = win.rect;
    const move = (ev: PointerEvent) => {
      const dx = ev.clientX - start.px;
      const dy = ev.clientY - start.py;
      let { x, y, w, h } = start;
      if (dir.includes("e")) w = Math.max(size.minW, start.w + dx);
      if (dir.includes("s")) h = Math.max(size.minH, start.h + dy);
      if (dir.includes("w")) {
        w = Math.max(size.minW, start.w - dx);
        x = start.x + start.w - w;
      }
      if (dir.includes("n")) {
        h = Math.max(size.minH, start.h - dy);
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
    play(sound);
    fn();
  };

  const style = mobile
    ? { top: MENUBAR_H, left: 0, right: 0, bottom: 0, zIndex: os.zOf(win.id) }
    : win.maximized
      ? { top: MENUBAR_H, left: 0, right: 0, bottom: DOCK_SPACE - 14, zIndex: os.zOf(win.id) }
      : {
          left: win.rect.x,
          top: win.rect.y,
          width: win.rect.w,
          height: win.rect.h,
          zIndex: os.zOf(win.id),
        };

  return (
    <motion.div
      ref={ref}
      role="dialog"
      aria-label={title}
      inert={win.minimized}
      onPointerDown={() => !active && os.focus(win.id)}
      initial={
        reduce ? false : mobile ? { y: "100%", opacity: 1 } : { opacity: 0, scale: 0.92, y: 16 }
      }
      animate={
        win.minimized
          ? mobile
            ? { y: "100%", opacity: 1 }
            : { opacity: 0, scale: 0.5, y: 360 }
          : mobile
            ? { y: 0, opacity: 1 }
            : { opacity: 1, scale: 1, y: 0 }
      }
      exit={mobile ? { y: "100%" } : { opacity: 0, scale: 0.94, y: 8 }}
      transition={{ type: "spring", stiffness: 320, damping: 30, mass: 0.8 }}
      style={{
        ...style,
        pointerEvents: win.minimized ? "none" : "auto",
        transformOrigin: "50% 100%",
      }}
      className={`fixed flex flex-col overflow-hidden border border-border bg-card ${mobile ? "" : "rounded-2xl"} ${active ? "shadow-lift" : "shadow-lg"}`}
    >
      <div
        onPointerDown={startDrag}
        onDoubleClick={() => !mobile && os.toggleMax(win.id)}
        className={`relative flex h-11 shrink-0 select-none items-center gap-3 border-b border-border px-3.5 ${mobile ? "" : "cursor-grab active:cursor-grabbing"} ${active ? "bg-secondary" : "bg-secondary/60"}`}
      >
        {mobile ? (
          <button
            type="button"
            onClick={act(() => os.close(win.id), "close")}
            aria-label={t.os.win.back}
            className="flex h-8 items-center gap-1 rounded-full pr-2 text-primary"
          >
            <ArrowLeft className="h-5 w-5" />
            <span className="text-sm font-semibold">{t.os.win.back}</span>
          </button>
        ) : (
          <div className="group/lights flex items-center gap-2">
            <button
              type="button"
              onClick={act(() => os.close(win.id), "close")}
              aria-label={t.os.win.close}
              className={`${lightClass} bg-destructive`}
            >
              <X className="h-2.5 w-2.5" strokeWidth={3} />
            </button>
            <button
              type="button"
              onClick={act(() => os.minimize(win.id), "tick")}
              aria-label={t.os.win.minimize}
              className={`${lightClass} bg-ember`}
            >
              <Minus className="h-2.5 w-2.5" strokeWidth={3} />
            </button>
            <button
              type="button"
              onClick={act(() => os.toggleMax(win.id), "pop")}
              aria-label={win.maximized ? t.os.win.restore : t.os.win.maximize}
              className={`${lightClass} bg-primary`}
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
        className="@container relative min-h-0 flex-1 overflow-auto overscroll-contain bg-background/40"
      >
        {renderApp(win)}
      </div>
      {!mobile &&
        !win.maximized &&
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
