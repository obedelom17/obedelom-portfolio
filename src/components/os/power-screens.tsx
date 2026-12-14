import { AnimatePresence, motion } from "motion/react";
import { LogIn, Moon, Power, RotateCw } from "lucide-react";
import { useEffect } from "react";
import { useClockFormat, useNow, useT } from "@/lib/i18n-os";
import { useSettings } from "@/lib/settings";
import { useSystem } from "@/lib/system";
import { Wallpaper } from "./wallpaper";
import { ACCENTS } from "@/lib/settings";

export function BootScreen() {
  const sys = useSystem();
  const t = useT();
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = window.setTimeout(sys.bootDone, reduce ? 0 : 2200);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <motion.div
      exit={{ opacity: 0 }}
      transition={{ duration: 0.6 }}
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center gap-10 bg-black text-white"
      aria-hidden
    >
      <motion.span
        initial={{ scale: 0.6, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: "spring", stiffness: 160, damping: 14 }}
        className="relative flex h-24 w-24 items-center justify-center rounded-full border-[9px] border-primary"
      >
        <span className="absolute inset-0 animate-ping rounded-full border-2 border-primary/50" />
        <span className="h-5 w-5 rounded-full bg-primary" />
      </motion.span>
      <motion.p
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="font-display text-2xl font-black uppercase tracking-wide"
      >
        ObedOS
      </motion.p>
      <div className="h-1 w-56 overflow-hidden rounded-full bg-white/15">
        <motion.div
          className="h-full bg-primary"
          initial={{ width: 0 }}
          animate={{ width: "100%" }}
          transition={{ duration: 1.9, ease: "easeInOut" }}
        />
      </div>
      <p className="label-mono text-white/40">{t("Demarrage", "Starting up")}</p>
    </motion.div>
  );
}

export function LockScreen() {
  const sys = useSystem();
  const t = useT();
  const s = useSettings();
  const now = useNow(1000);
  const f = useClockFormat();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Enter" && sys.unlock();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [sys]);
  const initials = s.userName.slice(0, 2).toUpperCase();
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.08, filter: "blur(14px)" }}
      transition={{ duration: 0.5 }}
      className="fixed inset-0 z-[80] flex flex-col items-center justify-between overflow-hidden py-16 text-white"
    >
      <div className="absolute inset-0 scale-110 blur-2xl">
        <Wallpaper id={s.wallpaper} />
      </div>
      <div className="absolute inset-0 bg-black/30" />
      <div className="relative text-center">
        <p className="text-lg capitalize drop-shadow">{now ? f.date(now, true) : ""}</p>
        <p className="text-8xl font-thin tabular-nums drop-shadow-lg sm:text-9xl">
          {now ? f.time(now) : "--:--"}
        </p>
      </div>
      <motion.div
        initial={{ y: 30, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.2 }}
        className="relative flex flex-col items-center gap-4"
      >
        <span
          style={{ background: ACCENTS[s.userColor].value }}
          className="flex h-20 w-20 items-center justify-center rounded-full text-2xl font-bold shadow-lg ring-4 ring-white/25"
        >
          {initials}
        </span>
        <p className="text-xl font-semibold drop-shadow">{s.userName}</p>
        <button
          type="button"
          onClick={sys.unlock}
          autoFocus
          className="glass flex items-center gap-2 rounded-full px-6 py-2.5 text-sm font-semibold text-white transition-transform hover:scale-105"
        >
          <LogIn className="h-4 w-4" />
          {t("Entrer", "Enter")}
        </button>
        <p className="label-mono text-white/70">{t("ou appuie sur Entree", "or press Enter")}</p>
      </motion.div>
      <div className="relative flex gap-6">
        {[
          [Moon, t("Veille", "Sleep"), sys.sleep],
          [RotateCw, t("Redemarrer", "Restart"), sys.restart],
          [Power, t("Eteindre", "Shut down"), sys.shutdown],
        ].map(([Icon, label, action]) => {
          const I = Icon as typeof Moon;
          return (
            <button
              key={String(label)}
              type="button"
              onClick={action as () => void}
              className="flex flex-col items-center gap-1.5 text-xs text-white/80 transition-colors hover:text-white"
            >
              <span className="glass flex h-11 w-11 items-center justify-center rounded-full">
                <I className="h-5 w-5" />
              </span>
              {String(label)}
            </button>
          );
        })}
      </div>
    </motion.div>
  );
}

/** Black screen: wakes on any input (sleep) or on the power button (off). */
export function DarkScreen({ mode }: { mode: "sleeping" | "off" | "restarting" }) {
  const sys = useSystem();
  const t = useT();
  useEffect(() => {
    if (mode !== "sleeping") return;
    const wake = () => sys.wake();
    window.addEventListener("pointerdown", wake);
    window.addEventListener("keydown", wake);
    const timer = window.setTimeout(
      () => window.addEventListener("pointermove", wake, { once: true }),
      800,
    );
    return () => {
      window.removeEventListener("pointerdown", wake);
      window.removeEventListener("keydown", wake);
      window.removeEventListener("pointermove", wake);
      window.clearTimeout(timer);
    };
  }, [mode, sys]);
  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.7 }}
        className="fixed inset-0 z-[110] flex flex-col items-center justify-center gap-6 bg-black text-white"
      >
        {mode === "off" && (
          <button
            type="button"
            onClick={sys.powerOn}
            aria-label={t("Allumer", "Power on")}
            className="group flex h-20 w-20 items-center justify-center rounded-full border border-white/25 text-white/70 transition-all hover:scale-110 hover:border-primary hover:text-primary"
          >
            <Power className="h-8 w-8" />
          </button>
        )}
        {mode === "off" && (
          <p className="label-mono text-white/40">
            {t("Appuie pour allumer", "Press to power on")}
          </p>
        )}
        {mode === "restarting" && <RotateCw className="h-8 w-8 animate-spin text-white/70" />}
      </motion.div>
    </AnimatePresence>
  );
}
