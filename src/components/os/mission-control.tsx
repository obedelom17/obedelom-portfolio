import { motion } from "motion/react";
import { X } from "lucide-react";
import { appFor } from "@/lib/apps-meta";
import { useT } from "@/lib/i18n-os";
import { useOs } from "@/lib/os";
import { useSystem } from "@/lib/system";
import { AppIcon } from "./app-icon";

/** Every open window as a card; pick one to bring it forward. */
export function MissionControl() {
  const t = useT();
  const os = useOs();
  const sys = useSystem();
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={sys.closeOverlay}
      className="fixed inset-0 z-[45] flex flex-col items-center overflow-auto bg-black/55 px-8 pb-28 pt-16 backdrop-blur-xl"
    >
      <p className="label-mono text-white/70">Mission Control</p>
      {os.wins.length === 0 ? (
        <p className="mt-24 text-lg text-white/80">
          {t("Aucune fenetre ouverte", "No open windows")}
        </p>
      ) : (
        <ul className="mt-8 grid w-full max-w-5xl grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-6">
          {os.wins.map((w, i) => {
            const meta = appFor(w.app);
            return (
              <motion.li
                key={w.id}
                initial={{ opacity: 0, scale: 0.8, y: 30 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                transition={{ delay: i * 0.04, type: "spring", stiffness: 280, damping: 22 }}
                className="group relative"
              >
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    os.focus(w.id);
                    sys.closeOverlay();
                  }}
                  className="glass-strong flex aspect-[16/10] w-full flex-col items-center justify-center gap-3 rounded-2xl p-4 text-foreground transition-transform duration-200 group-hover:scale-[1.04]"
                >
                  <AppIcon id={w.app} size={56} />
                  <span className="max-w-full truncate text-sm font-semibold">
                    {w.title ?? t(meta.name[0], meta.name[1])}
                  </span>
                  {w.minimized && (
                    <span className="label-mono text-muted-foreground">
                      {t("Reduite", "Minimized")}
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => os.close(w.id)}
                  aria-label={t("Fermer", "Close")}
                  className="absolute -right-2 -top-2 flex h-7 w-7 items-center justify-center rounded-full bg-[#ff5f57] text-black opacity-0 shadow-lg transition-opacity group-hover:opacity-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </motion.li>
            );
          })}
        </ul>
      )}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          os.minimizeAll();
          sys.closeOverlay();
        }}
        className="glass mt-10 rounded-full px-5 py-2 text-sm font-semibold text-foreground"
      >
        {t("Afficher le bureau", "Show Desktop")}
      </button>
    </motion.div>
  );
}
