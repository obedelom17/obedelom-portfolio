import { FileText, Folder } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import { APPS_BY_ID } from "@/lib/apps-meta";
import { useT } from "@/lib/i18n-os";
import { useOs } from "@/lib/os";
import { childrenOf, kindOf, vfs, vfsStore, type VNode } from "@/lib/vfs";
import { AppIcon } from "./app-icon";
import { usePrompt } from "./prompt";

const CELL_W = 96;
const CELL_H = 104;
const MARGIN = 12;

function Glyph({ node }: { node: VNode }) {
  const kind = kindOf(node);
  if (kind === "app") return <AppIcon id={String(node.meta?.["app"] ?? "about")} size={52} />;
  if (kind === "project") return <AppIcon id="projects" size={52} />;
  const Icon = kind === "folder" ? Folder : FileText;
  return (
    <span
      className={`flex h-[52px] w-[52px] items-center justify-center rounded-[14px] shadow-lg ${kind === "folder" ? "bg-gradient-to-b from-sky-300 to-sky-500 text-white" : "bg-gradient-to-b from-white to-slate-200 text-slate-700"}`}
    >
      <Icon className="h-7 w-7" strokeWidth={1.6} />
    </span>
  );
}

/** Items of the Desktop folder, draggable and snapped to a grid. Positions are saved on each item. */
export function DesktopIcons() {
  const t = useT();
  const os = useOs();
  const tree = vfsStore.use();
  const { ask } = usePrompt();
  const [selected, setSelected] = useState<string | null>(null);
  const [drag, setDrag] = useState<{ id: string; x: number; y: number } | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const items = childrenOf(tree, "desktop");

  useEffect(() => {
    const clear = () => setSelected(null);
    window.addEventListener("desktop-clear", clear);
    return () => window.removeEventListener("desktop-clear", clear);
  }, []);

  const rows = () =>
    Math.max(1, Math.floor(((box.current?.clientHeight ?? 700) - MARGIN) / CELL_H));
  const defaultPos = (i: number) => ({
    x: MARGIN + Math.floor(i / rows()) * CELL_W,
    y: MARGIN + (i % rows()) * CELL_H,
  });

  const startDrag = (e: React.PointerEvent, node: VNode, base: { x: number; y: number }) => {
    if (e.button !== 0) return;
    setSelected(node.id);
    const start = { px: e.clientX, py: e.clientY };
    let moved = false;
    let last = base;
    const move = (ev: PointerEvent) => {
      if (!moved && Math.hypot(ev.clientX - start.px, ev.clientY - start.py) < 5) return;
      moved = true;
      last = { x: base.x + ev.clientX - start.px, y: base.y + ev.clientY - start.py };
      setDrag({ id: node.id, ...last });
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      setDrag(null);
      if (!moved) return;
      const snap = {
        x: MARGIN + Math.max(0, Math.round((last.x - MARGIN) / CELL_W)) * CELL_W,
        y: MARGIN + Math.max(0, Math.round((last.y - MARGIN) / CELL_H)) * CELL_H,
      };
      const taken = items.some(
        (o) =>
          o.id !== node.id && Number(o.meta?.["x"]) === snap.x && Number(o.meta?.["y"]) === snap.y,
      );
      if (!taken) vfs.setMeta(node.id, snap);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };

  return (
    <div ref={box} className="absolute inset-0">
      {items.map((node, i) => {
        const pos =
          node.meta?.["x"] !== undefined && Number(node.meta["x"]) >= 0
            ? { x: Number(node.meta["x"]), y: Number(node.meta["y"]) }
            : defaultPos(i);
        const shown = drag?.id === node.id ? drag : pos;
        const label =
          node.mime === "application/x-obedos-app" ? node.name.replace(/\.app$/, "") : node.name;
        const appName = node.meta?.["app"] ? APPS_BY_ID[String(node.meta["app"])] : undefined;
        return (
          <ContextMenu key={node.id}>
            <ContextMenuTrigger asChild>
              <button
                type="button"
                onPointerDown={(e) => startDrag(e, node, pos)}
                onDoubleClick={() => os.openNode(node)}
                onKeyDown={(e) => e.key === "Enter" && os.openNode(node)}
                style={{
                  left: shown.x,
                  top: shown.y,
                  width: CELL_W - 8,
                  transition: drag?.id === node.id ? "none" : "left 0.2s, top 0.2s",
                }}
                className={`absolute flex touch-none flex-col items-center gap-1.5 rounded-lg p-2 text-[var(--desk-fg)] ${selected === node.id ? "bg-white/20 ring-1 ring-white/40" : "hover:bg-white/10"}`}
              >
                <Glyph node={node} />
                <span className="line-clamp-2 break-all text-center text-[12px] font-medium leading-tight [text-shadow:0_1px_6px_rgb(0_0_0/0.55)]">
                  {appName ? t(appName.name[0], appName.name[1]) : label}
                </span>
              </button>
            </ContextMenuTrigger>
            <ContextMenuContent>
              <ContextMenuItem onSelect={() => os.openNode(node)}>
                {t("Ouvrir", "Open")}
              </ContextMenuItem>
              <ContextMenuItem
                onSelect={async () => {
                  const name = await ask(t("Renommer", "Rename"), node.name);
                  if (name) vfs.rename(node.id, name);
                }}
              >
                {t("Renommer", "Rename")}
              </ContextMenuItem>
              <ContextMenuSeparator />
              <ContextMenuItem onSelect={() => vfs.trash(node.id)}>
                {t("Mettre a la corbeille", "Move to Trash")}
              </ContextMenuItem>
            </ContextMenuContent>
          </ContextMenu>
        );
      })}
    </div>
  );
}
