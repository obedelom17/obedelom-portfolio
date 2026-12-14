import { AnimatePresence, motion } from "motion/react";
import { X } from "lucide-react";
import { useSystem } from "@/lib/system";
import { AppIcon } from "./app-icon";

/** Notification banners that slide in at the top right. */
export function Banners() {
  const sys = useSystem();
  return (
    <div className="pointer-events-none fixed right-3 top-11 z-[50] flex w-[min(360px,calc(100vw-1.5rem))] flex-col gap-2">
      <AnimatePresence>
        {sys.banners.map((b) => (
          <motion.div
            key={b.id}
            layout
            initial={{ x: 380, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: 380, opacity: 0 }}
            transition={{ type: "spring", stiffness: 320, damping: 28 }}
            className="glass-strong pointer-events-auto flex gap-3 rounded-2xl p-3 shadow-lift"
          >
            <AppIcon id={b.app} size={38} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">{b.title}</p>
              {b.body && <p className="line-clamp-2 text-xs text-muted-foreground">{b.body}</p>}
            </div>
            <button
              type="button"
              onClick={() => sys.dismissBanner(b.id)}
              aria-label="Close"
              className="self-start rounded-full p-1 text-muted-foreground hover:bg-foreground/10"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
