import { motion } from "motion/react";
import { ChevronLeft, ChevronRight, Trash2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useApp } from "@/lib/app-context";
import { FIRST_YEAR } from "@/lib/content";
import { useClockFormat, useNow, useT } from "@/lib/i18n-os";
import { useOs } from "@/lib/os";
import { notificationsStore } from "@/lib/os-data";
import { useSystem } from "@/lib/system";
import { usePortfolio } from "@/hooks/use-portfolio";
import { AppIcon } from "./app-icon";

function MiniCalendar() {
  const { lang } = useApp();
  const [cursor, setCursor] = useState(() => new Date());
  const today = new Date();
  const cells = useMemo(() => {
    const first = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
    const offset = (first.getDay() + 6) % 7;
    const days = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0).getDate();
    return [
      ...Array.from({ length: offset }, () => 0),
      ...Array.from({ length: days }, (_, i) => i + 1),
    ];
  }, [cursor]);
  const label = new Intl.DateTimeFormat(lang === "fr" ? "fr-FR" : "en-GB", {
    month: "long",
    year: "numeric",
  }).format(cursor);
  const heads =
    lang === "fr" ? ["L", "M", "M", "J", "V", "S", "D"] : ["M", "T", "W", "T", "F", "S", "S"];
  const shift = (n: number) => setCursor((c) => new Date(c.getFullYear(), c.getMonth() + n, 1));
  return (
    <div className="rounded-2xl bg-foreground/5 p-3">
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold capitalize">{label}</p>
        <div className="flex gap-1">
          <button
            type="button"
            onClick={() => shift(-1)}
            aria-label="Previous month"
            className="rounded-md p-1 hover:bg-foreground/10"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => shift(1)}
            aria-label="Next month"
            className="rounded-md p-1 hover:bg-foreground/10"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
      <div className="mt-2 grid grid-cols-7 gap-y-1 text-center text-xs">
        {heads.map((h, i) => (
          <span key={i} className="text-muted-foreground">
            {h}
          </span>
        ))}
        {cells.map((d, i) => (
          <span
            key={i}
            className={`mx-auto flex h-7 w-7 items-center justify-center rounded-full tabular-nums ${d && d === today.getDate() && cursor.getMonth() === today.getMonth() && cursor.getFullYear() === today.getFullYear() ? "bg-primary font-bold text-primary-foreground" : ""}`}
          >
            {d || ""}
          </span>
        ))}
      </div>
    </div>
  );
}

const ago = (at: number, t: (fr: string, en: string) => string) => {
  const m = Math.floor((Date.now() - at) / 60000);
  return m < 1
    ? t("A l'instant", "Just now")
    : m < 60
      ? t(`Il y a ${m} min`, `${m} min ago`)
      : t(`Il y a ${Math.floor(m / 60)} h`, `${Math.floor(m / 60)} h ago`);
};

export function NotificationCenter() {
  const t = useT();
  const sys = useSystem();
  const os = useOs();
  const f = useClockFormat();
  const now = useNow(1000);
  const notifications = notificationsStore.use();
  const { projects, certifications } = usePortfolio();

  useEffect(() => {
    notificationsStore.set((list) =>
      list.some((n) => !n.read) ? list.map((n) => ({ ...n, read: true })) : list,
    );
  }, []);

  return (
    <>
      <div className="fixed inset-0 z-[43]" onClick={sys.closeOverlay} />
      <motion.aside
        initial={{ x: 420, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        exit={{ x: 420, opacity: 0 }}
        transition={{ type: "spring", stiffness: 300, damping: 32 }}
        className="glass-strong fixed bottom-2 right-2 top-10 z-[44] flex w-[min(380px,calc(100vw-1rem))] flex-col gap-3 overflow-auto rounded-3xl p-4 shadow-lift"
      >
        <div>
          <p className="text-4xl font-bold tabular-nums">{now ? f.time(now) : "--:--"}</p>
          <p className="text-sm capitalize text-muted-foreground">{now ? f.date(now, true) : ""}</p>
        </div>
        <MiniCalendar />
        <div className="rounded-2xl bg-foreground/5 p-3">
          <p className="label-mono flex items-center gap-2 text-muted-foreground">
            <span className="h-2 w-2 animate-pulse rounded-full bg-primary" />
            {t("Disponible pour de nouveaux projets", "Available for new projects")}
          </p>
          <div className="mt-3 grid grid-cols-3 text-center">
            {[
              [projects.length, t("Projets", "Projects")],
              [certifications.length, "Certifs"],
              [FIRST_YEAR, t("Depuis", "Since")],
            ].map(([v, l]) => (
              <div key={String(l)}>
                <p className="text-xl font-bold tabular-nums">{v}</p>
                <p className="text-[11px] text-muted-foreground">{l}</p>
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={() => os.open("contact")}
            className="mt-3 w-full rounded-lg bg-primary py-2 text-sm font-semibold text-primary-foreground"
          >
            {t("Contacter Obed", "Contact Obed")}
          </button>
        </div>
        <div className="flex items-center justify-between">
          <p className="text-sm font-semibold">Notifications</p>
          {notifications.length > 0 && (
            <button
              type="button"
              onClick={() => notificationsStore.set([])}
              className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
            >
              <Trash2 className="h-3.5 w-3.5" /> {t("Tout effacer", "Clear all")}
            </button>
          )}
        </div>
        {notifications.length === 0 ? (
          <p className="rounded-2xl bg-foreground/5 p-4 text-center text-sm text-muted-foreground">
            {t("Aucune notification", "No notifications")}
          </p>
        ) : (
          <ul className="space-y-2">
            {notifications.map((n) => (
              <motion.li
                key={n.id}
                layout
                initial={{ opacity: 0, x: 30 }}
                animate={{ opacity: 1, x: 0 }}
                className="flex gap-3 rounded-2xl bg-foreground/5 p-3"
              >
                <AppIcon id={n.app} size={34} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{n.title}</p>
                  {n.body && <p className="text-xs text-muted-foreground">{n.body}</p>}
                  <p className="mt-1 text-[11px] text-muted-foreground">{ago(n.at, t)}</p>
                </div>
              </motion.li>
            ))}
          </ul>
        )}
      </motion.aside>
    </>
  );
}
