import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
  type MotionValue,
} from "motion/react";
import { useRef } from "react";
import { useApp } from "@/lib/app-context";
import { useOs, type AppId } from "@/lib/os";
import { play } from "@/lib/sound";
import { APPS, APP_ORDER } from "./registry";

export function AppTile({
  id,
  size,
  className = "",
}: {
  id: AppId;
  size: number;
  className?: string;
}) {
  const { icon: Icon, tone } = APPS[id];
  return (
    <span
      style={{ width: size, height: size }}
      className={`flex items-center justify-center rounded-[24%] shadow-lg ${tone} ${className}`}
    >
      <Icon style={{ width: size * 0.5, height: size * 0.5 }} strokeWidth={1.8} />
    </span>
  );
}

function DockIcon({
  id,
  mouseX,
  reduce,
}: {
  id: AppId;
  mouseX: MotionValue<number>;
  reduce: boolean;
}) {
  const { t } = useApp();
  const os = useOs();
  const ref = useRef<HTMLButtonElement>(null);
  const distance = useTransform(mouseX, (v) => {
    const b = ref.current?.getBoundingClientRect();
    return v - (b?.x ?? 0) - (b?.width ?? 0) / 2;
  });
  const target = useTransform(distance, [-140, 0, 140], reduce ? [46, 46, 46] : [46, 74, 46]);
  const size = useSpring(target, { mass: 0.1, stiffness: 190, damping: 14 });
  const running = os.isOpen(id);
  const label = t.os.apps[id] ?? id;

  const onClick = () => {
    const wins = os.wins.filter((w) => (id === "projects" ? w.app === "projects" : w.app === id));
    const win = wins[0];
    if (win && !win.minimized && os.activeId === win.id) {
      play("tick");
      os.minimize(win.id);
      return;
    }
    play("pop");
    os.open(id);
  };

  return (
    <div className="group relative flex flex-col items-center">
      <span className="label-mono pointer-events-none absolute -top-10 whitespace-nowrap rounded-md border border-border bg-card px-2.5 py-1.5 opacity-0 shadow-lg transition-opacity group-hover:opacity-100">
        {label}
      </span>
      <motion.button
        ref={ref}
        type="button"
        onClick={onClick}
        aria-label={label}
        style={{ width: size, height: size }}
        className="block outline-offset-4 active:brightness-90"
      >
        <motion.span
          style={{ width: size, height: size }}
          className={`flex items-center justify-center rounded-[24%] shadow-lg ${APPS[id].tone}`}
        >
          <DockGlyph id={id} size={size} />
        </motion.span>
      </motion.button>
      <span
        className={`mt-1 h-1 w-1 rounded-full ${running ? "bg-foreground/70" : "bg-transparent"}`}
      />
    </div>
  );
}

function DockGlyph({ id, size }: { id: AppId; size: MotionValue<number> }) {
  const Icon = APPS[id].icon;
  const scale = useTransform(size, (s) => s / 46);
  return (
    <motion.span style={{ scale }} className="flex">
      <Icon className="h-6 w-6" strokeWidth={1.8} />
    </motion.span>
  );
}

export function Dock() {
  const mouseX = useMotionValue(Infinity);
  const reduce = useReducedMotion() ?? false;
  const ids = APP_ORDER.filter((id) => APPS[id].dock);
  return (
    <motion.nav
      aria-label="Dock"
      initial={reduce ? false : { y: 120, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ type: "spring", stiffness: 200, damping: 24, delay: 0.1 }}
      onPointerMove={(e) => e.pointerType === "mouse" && mouseX.set(e.clientX)}
      onPointerLeave={() => mouseX.set(Infinity)}
      className="glass fixed bottom-3 left-1/2 z-[35] flex h-[74px] max-w-[calc(100vw-1rem)] -translate-x-1/2 items-end gap-2 rounded-3xl px-3 pb-2 shadow-lift"
    >
      {ids.map((id) => (
        <DockIcon key={id} id={id} mouseX={mouseX} reduce={reduce} />
      ))}
    </motion.nav>
  );
}
