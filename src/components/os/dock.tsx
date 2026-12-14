import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
  type MotionValue,
} from "motion/react";
import { Trash2 } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import { APP_LIST, appFor } from "@/lib/apps-meta";
import { useT } from "@/lib/i18n-os";
import { useOs } from "@/lib/os";
import { setSetting, useSettings } from "@/lib/settings";
import { play } from "@/lib/sound";
import { NODE_DND, TRASH, trashedNodes, vfs, vfsStore } from "@/lib/vfs";
import { AppIcon } from "./app-icon";

type Axis = "x" | "y";

function DockSlot({
  pointer,
  axis,
  base,
  magnify,
  children,
  label,
}: {
  pointer: MotionValue<number>;
  axis: Axis;
  base: number;
  magnify: boolean;
  children: (size: MotionValue<number>) => React.ReactNode;
  label: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const distance = useTransform(pointer, (v) => {
    const b = ref.current?.getBoundingClientRect();
    if (!b) return 999;
    return v - (axis === "x" ? b.x + b.width / 2 : b.y + b.height / 2);
  });
  const target = useTransform(
    distance,
    [-150, 0, 150],
    magnify ? [base, base * 1.55, base] : [base, base, base],
  );
  const size = useSpring(target, { mass: 0.1, stiffness: 190, damping: 14 });
  return (
    <div
      ref={ref}
      className="group relative flex items-center justify-center"
      style={{
        width: axis === "x" ? undefined : base + 6,
        height: axis === "y" ? undefined : undefined,
      }}
    >
      <span
        className="label-mono pointer-events-none absolute z-10 whitespace-nowrap rounded-md border border-border bg-popover px-2.5 py-1.5 text-popover-foreground opacity-0 shadow-lg transition-opacity group-hover:opacity-100"
        style={axis === "x" ? { bottom: "calc(100% + 14px)" } : { left: "calc(100% + 14px)" }}
      >
        {label}
      </span>
      {children(size)}
    </div>
  );
}

function Magnified({
  size,
  children,
}: {
  size: MotionValue<number>;
  children: (px: number) => React.ReactNode;
}) {
  const [px, setPx] = useState(size.get());
  useEffect(() => size.on("change", (v) => setPx(Math.round(v))), [size]);
  return (
    <motion.div style={{ width: size, height: size }} className="flex items-center justify-center">
      {children(px)}
    </motion.div>
  );
}

export function Dock() {
  const t = useT();
  const os = useOs();
  const s = useSettings();
  const tree = vfsStore.use();
  const reduce = useReducedMotion() || s.motion === "reduced";
  const pointer = useMotionValue(-9999);
  const axis: Axis = s.dockPosition === "bottom" ? "x" : "y";
  const [reveal, setReveal] = useState(false);
  const [bouncing, setBouncing] = useState<Set<string>>(new Set());
  const known = useRef<Set<string>>(new Set());
  const [overTrash, setOverTrash] = useState(false);

  const running = useMemo(
    () => [...new Set(os.wins.map((w) => (w.app === "project" ? "projects" : w.app)))],
    [os.wins],
  );
  const pinned = s.pinned.filter(
    (id) => APP_LIST.some((a) => a.id === id) && !s.removedApps.includes(id),
  );
  const extras = running.filter((id) => !pinned.includes(id) && !appFor(id).hidden);
  const minimized = os.wins.filter((w) => w.minimized);
  const trashCount = trashedNodes(tree).length;

  useEffect(() => {
    const fresh = running.filter((id) => !known.current.has(id));
    fresh.forEach((id) => known.current.add(id));
    if (running.length === 0) known.current.clear();
    if (fresh.length === 0) return;
    setBouncing((b) => new Set([...b, ...fresh]));
    const timer = window.setTimeout(
      () => setBouncing((b) => new Set([...b].filter((id) => !fresh.includes(id)))),
      1500,
    );
    return () => window.clearTimeout(timer);
  }, [running]);

  const launch = (id: string) => {
    if (s.uiSounds) play("pop");
    const wins = os.wins.filter((w) =>
      id === "projects" ? w.app === "projects" || w.app === "project" : w.app === id,
    );
    if (wins.length === 0) return void os.open(id);
    const front =
      [...os.order]
        .reverse()
        .map((wid) => wins.find((w) => w.id === wid))
        .find(Boolean) ?? wins[0];
    if (front && !front.minimized && os.activeId === front.id && wins.length === 1)
      return os.minimize(front.id);
    if (front) os.focus(front.id);
  };

  const hidden = s.dockAutohide && !reveal;
  const position = s.dockPosition;
  const wrapper =
    position === "bottom"
      ? "bottom-2 left-1/2 -translate-x-1/2 flex-row items-end"
      : position === "left"
        ? "left-2 top-1/2 -translate-y-1/2 flex-col items-center"
        : "right-2 top-1/2 -translate-y-1/2 flex-col items-center";
  const hiddenShift =
    position === "bottom" ? { y: 120 } : position === "left" ? { x: -120 } : { x: 120 };

  const item = (id: string) => (
    <DockSlot
      key={id}
      pointer={pointer}
      axis={axis}
      base={s.dockSize}
      magnify={s.dockMagnify && !reduce}
      label={t(appFor(id).name[0], appFor(id).name[1])}
    >
      {(size) => (
        <ContextMenu>
          <ContextMenuTrigger asChild>
            <button
              type="button"
              onClick={() => launch(id)}
              aria-label={t(appFor(id).name[0], appFor(id).name[1])}
              className={`relative flex flex-col items-center outline-offset-4 active:brightness-90 ${position === "bottom" ? "pb-2" : position === "left" ? "pl-2" : "pr-2"}`}
            >
              <Magnified size={size}>
                {(px) => (
                  <AppIcon
                    id={id}
                    size={Math.max(24, px - 4)}
                    className={bouncing.has(id) ? "animate-bounce-launch" : ""}
                  />
                )}
              </Magnified>
              {running.includes(id) && (
                <span
                  className={`absolute h-1 w-1 rounded-full bg-foreground/80 ${position === "bottom" ? "bottom-0.5" : position === "left" ? "left-0 top-1/2 -translate-y-1/2" : "right-0 top-1/2 -translate-y-1/2"}`}
                />
              )}
            </button>
          </ContextMenuTrigger>
          <ContextMenuContent>
            <ContextMenuItem onSelect={() => launch(id)}>
              {running.includes(id) ? t("Afficher", "Show") : t("Ouvrir", "Open")}
            </ContextMenuItem>
            {!appFor(id).singleton && (
              <ContextMenuItem onSelect={() => os.open(id, {}, { fresh: true })}>
                {t("Nouvelle fenetre", "New Window")}
              </ContextMenuItem>
            )}
            {running.includes(id) && (
              <ContextMenuItem onSelect={() => os.closeApp(id)}>
                {t("Quitter", "Quit")}
              </ContextMenuItem>
            )}
            <ContextMenuSeparator />
            {pinned.includes(id) ? (
              <ContextMenuItem
                onSelect={() =>
                  setSetting(
                    "pinned",
                    s.pinned.filter((p) => p !== id),
                  )
                }
              >
                {t("Retirer du Dock", "Remove from Dock")}
              </ContextMenuItem>
            ) : (
              <ContextMenuItem onSelect={() => setSetting("pinned", [...s.pinned, id])}>
                {t("Garder dans le Dock", "Keep in Dock")}
              </ContextMenuItem>
            )}
          </ContextMenuContent>
        </ContextMenu>
      )}
    </DockSlot>
  );

  const separator = (
    <span
      className={
        position === "bottom"
          ? "mx-1 mb-2 h-9 w-px self-end bg-foreground/20"
          : "my-1 h-px w-9 bg-foreground/20"
      }
    />
  );

  return (
    <>
      {s.dockAutohide && (
        <div
          onPointerEnter={() => setReveal(true)}
          className={`fixed z-30 ${position === "bottom" ? "inset-x-0 bottom-0 h-3" : position === "left" ? "inset-y-0 left-0 w-3" : "inset-y-0 right-0 w-3"}`}
        />
      )}
      <motion.nav
        aria-label="Dock"
        initial={reduce ? false : hiddenShift}
        animate={hidden ? { ...hiddenShift, opacity: 0.4 } : { x: 0, y: 0, opacity: 1 }}
        transition={{ type: "spring", stiffness: 220, damping: 26 }}
        onPointerMove={(e) =>
          e.pointerType === "mouse" && pointer.set(axis === "x" ? e.clientX : e.clientY)
        }
        onPointerEnter={() => setReveal(true)}
        onPointerLeave={() => {
          pointer.set(-9999);
          setReveal(false);
        }}
        className={`glass-strong fixed z-[35] flex gap-1.5 rounded-[26px] p-1.5 shadow-lift ${wrapper}`}
        style={{
          maxWidth: position === "bottom" ? "calc(100vw - 1rem)" : undefined,
          maxHeight: position === "bottom" ? undefined : "calc(100vh - 3.5rem)",
        }}
      >
        {pinned.map(item)}
        {extras.length > 0 && separator}
        {extras.map(item)}
        {minimized.length > 0 && separator}
        <AnimatePresence>
          {minimized.map((w) => (
            <motion.button
              key={w.id}
              layout
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0 }}
              type="button"
              onClick={() => os.focus(w.id)}
              aria-label={w.title ?? appFor(w.app).name[0]}
              className="relative self-center"
              style={{ opacity: 0.9 }}
            >
              <AppIcon id={w.app} size={Math.round(s.dockSize * 0.72)} />
            </motion.button>
          ))}
        </AnimatePresence>
        {separator}
        <DockSlot
          pointer={pointer}
          axis={axis}
          base={s.dockSize}
          magnify={s.dockMagnify && !reduce}
          label={t("Corbeille", "Trash")}
        >
          {(size) => (
            <button
              type="button"
              onClick={() => os.open("files", { dir: TRASH }, { key: "trash" })}
              aria-label={t("Corbeille", "Trash")}
              onDragOver={(e) => {
                if (e.dataTransfer.types.includes(NODE_DND)) {
                  e.preventDefault();
                  setOverTrash(true);
                }
              }}
              onDragLeave={() => setOverTrash(false)}
              onDrop={(e) => {
                e.preventDefault();
                setOverTrash(false);
                const id = e.dataTransfer.getData(NODE_DND);
                if (id) vfs.trash(id);
              }}
              className={`relative flex flex-col items-center outline-offset-4 ${position === "bottom" ? "pb-2" : position === "left" ? "pl-2" : "pr-2"}`}
            >
              <Magnified size={size}>
                {(px) => (
                  <span
                    style={{ width: Math.max(24, px - 4), height: Math.max(24, px - 4) }}
                    className={`flex items-center justify-center rounded-[26%] bg-gradient-to-b from-slate-300/80 to-slate-500/80 text-slate-900 shadow-lg transition-transform ${overTrash ? "scale-125" : ""}`}
                  >
                    <Trash2 style={{ width: px * 0.5, height: px * 0.5 }} strokeWidth={1.8} />
                    {trashCount > 0 && (
                      <span className="absolute -right-0.5 top-0 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold text-white">
                        {trashCount}
                      </span>
                    )}
                  </span>
                )}
              </Magnified>
            </button>
          )}
        </DockSlot>
      </motion.nav>
    </>
  );
}
