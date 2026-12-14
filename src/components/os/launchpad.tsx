import { motion } from "motion/react";
import { Search } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { APP_LIST } from "@/lib/apps-meta";
import { useT } from "@/lib/i18n-os";
import { useOs } from "@/lib/os";
import { useSettings } from "@/lib/settings";
import { play } from "@/lib/sound";
import { useSystem } from "@/lib/system";
import { AppIcon } from "./app-icon";

/** Full-screen grid of every installed app. Also the home screen on phones. */
export function Launchpad({ home = false }: { home?: boolean }) {
  const t = useT();
  const os = useOs();
  const sys = useSystem();
  const s = useSettings();
  const [query, setQuery] = useState("");
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (!home) input.current?.focus();
  }, [home]);

  const apps = useMemo(() => {
    const q = query.trim().toLowerCase();
    return APP_LIST.filter(
      (a) =>
        !a.hidden &&
        !s.removedApps.includes(a.id) &&
        (!q || `${a.name[0]} ${a.name[1]}`.toLowerCase().includes(q)),
    );
  }, [query, s.removedApps]);

  const open = (id: string) => {
    if (s.uiSounds) play("pop");
    sys.closeOverlay();
    os.open(id);
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      onClick={() => !home && sys.closeOverlay()}
      className={`${home ? "absolute inset-x-0 bottom-0 top-9" : "fixed inset-0 z-[45] bg-black/45 backdrop-blur-2xl"} flex flex-col items-center overflow-auto px-6 pb-32 pt-14`}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="glass flex w-full max-w-xs items-center gap-2 rounded-full px-4 py-2 text-foreground"
      >
        <Search className="h-4 w-4 text-muted-foreground" />
        <input
          ref={input}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t("Rechercher", "Search")}
          aria-label={t("Rechercher une application", "Search apps")}
          className="w-full bg-transparent text-sm outline-hidden placeholder:text-muted-foreground"
        />
      </div>
      <ul className="mt-10 grid w-full max-w-5xl grid-cols-[repeat(auto-fill,minmax(92px,1fr))] gap-x-4 gap-y-8">
        {apps.map((a, i) => (
          <motion.li
            key={a.id}
            initial={{ opacity: 0, scale: 0.7, y: 24 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{
              delay: Math.min(i * 0.015, 0.3),
              type: "spring",
              stiffness: 300,
              damping: 22,
            }}
          >
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                open(a.id);
              }}
              className="group flex w-full flex-col items-center gap-2"
            >
              <span className="transition-transform duration-200 group-hover:scale-110 group-active:scale-95">
                <AppIcon id={a.id} size={68} />
              </span>
              <span className="max-w-full truncate text-[13px] font-medium text-white [text-shadow:0_1px_8px_rgb(0_0_0/0.6)]">
                {t(a.name[0], a.name[1])}
              </span>
            </button>
          </motion.li>
        ))}
      </ul>
      {apps.length === 0 && (
        <p className="mt-10 text-white/70">{t("Aucune application", "No apps found")}</p>
      )}
    </motion.div>
  );
}
