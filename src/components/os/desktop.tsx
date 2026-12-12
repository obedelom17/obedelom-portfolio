import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import { SoundFx } from "@/components/fx/sound-fx";
import { useIsMobile } from "@/hooks/use-mobile";
import { useApp } from "@/lib/app-context";
import { FIRST_YEAR } from "@/lib/content";
import { MENUBAR_H, useOs, type AppId } from "@/lib/os";
import { usePortfolio } from "@/hooks/use-portfolio";
import { play } from "@/lib/sound";
import { Dock, AppTile } from "./dock";
import { MenuBar } from "./menubar";
import { Palette } from "./palette";
import { APPS, APP_ORDER } from "./registry";
import { WallpaperLayer } from "./wallpaper";
import { WindowFrame } from "./window";

function Boot({ done }: { done: boolean }) {
  const { t } = useApp();
  return (
    <AnimatePresence>
      {!done && (
        <motion.div
          key="boot"
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center gap-8 bg-foreground text-background"
          exit={{ opacity: 0 }}
          transition={{ duration: 0.6 }}
          aria-hidden
        >
          <span className="relative flex h-20 w-20 items-center justify-center rounded-full border-[8px] border-primary">
            <span className="h-4 w-4 rounded-full bg-primary" />
          </span>
          <p className="font-display text-xl font-black uppercase tracking-wide">{t.os.brand}</p>
          <div className="h-1 w-48 overflow-hidden rounded-full bg-background/15">
            <motion.div
              className="h-full bg-primary"
              initial={{ width: 0 }}
              animate={{ width: "100%" }}
              transition={{ duration: 1.3, ease: "easeInOut" }}
            />
          </div>
          <p className="label-mono text-background/50">{t.os.boot.starting}</p>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function DesktopIcons({
  selected,
  onSelect,
}: {
  selected: AppId | null;
  onSelect: (id: AppId | null) => void;
}) {
  const { t } = useApp();
  const os = useOs();
  const ids = APP_ORDER.filter((id) => APPS[id].desktop);
  return (
    <ul className="absolute bottom-28 left-2 top-12 flex flex-col flex-wrap content-start gap-1">
      {ids.map((id) => (
        <li key={id}>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onSelect(id);
            }}
            onDoubleClick={() => {
              play("pop");
              os.open(id);
            }}
            onKeyDown={(e) => e.key === "Enter" && os.open(id)}
            className={`flex w-[92px] flex-col items-center gap-1.5 rounded-lg p-2 text-[var(--desk-fg)] transition-colors hover:bg-white/10 ${selected === id ? "bg-white/20" : ""}`}
          >
            <AppTile id={id} size={52} />
            <span className="label-mono text-center leading-tight [text-shadow:0_1px_6px_oklch(0_0_0/0.45)]">
              {t.os.apps[id] ?? id}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

function Widget() {
  const { t } = useApp();
  const { projects, certifications } = usePortfolio();
  const stats = [
    { value: projects.length, label: t.hero.stats.projects },
    { value: certifications.length, label: t.hero.stats.certifications },
    { value: FIRST_YEAR, label: t.hero.stats.since },
  ];
  return (
    <div className="glass absolute right-4 top-14 hidden w-64 rounded-2xl p-4 shadow-lift lg:block">
      <p className="label-mono flex items-center gap-2">
        <span className="relative flex h-2 w-2">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-70" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-primary" />
        </span>
        {t.hero.available}
      </p>
      <p className="mt-3 font-display text-sm font-black uppercase leading-tight">
        AGBEBAVI Elom Obed
      </p>
      <p className="label-mono mt-1 text-muted-foreground">{t.hero.kicker}</p>
      <dl className="mt-4 grid grid-cols-3 gap-2 border-t border-border pt-3">
        {stats.map((s) => (
          <div key={s.label} className="flex flex-col-reverse">
            <dt className="label-mono text-[0.6rem] leading-tight text-muted-foreground">
              {s.label}
            </dt>
            <dd className="font-display text-xl font-extrabold tabular-nums">{s.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function MobileHome() {
  const { t } = useApp();
  const os = useOs();
  const dockIds: AppId[] = ["about", "projects", "terminal", "contact"];
  const grid = APP_ORDER.filter((id) => APPS[id].desktop && !dockIds.includes(id));
  return (
    <div className="absolute inset-x-0 bottom-0 top-9 flex flex-col overflow-auto px-5 pb-28 pt-6 text-[var(--desk-fg)]">
      <p className="label-mono opacity-70">{t.os.home.greeting}</p>
      <h1 className="mt-2 font-display text-3xl font-black uppercase leading-[0.95]">
        AGBEBAVI
        <br />
        Elom Obed
      </h1>
      <p className="label-mono mt-3 opacity-70">{t.hero.kicker}</p>
      <ul className="mt-10 grid grid-cols-4 gap-x-2 gap-y-6">
        {grid.map((id) => (
          <li key={id}>
            <button
              type="button"
              onClick={() => {
                play("pop");
                os.open(id);
              }}
              className="flex w-full flex-col items-center gap-2"
            >
              <AppTile id={id} size={60} />
              <span className="label-mono text-center leading-tight [text-shadow:0_1px_6px_oklch(0_0_0/0.45)]">
                {t.os.apps[id] ?? id}
              </span>
            </button>
          </li>
        ))}
      </ul>
      <p className="label-mono mt-auto pt-10 text-center opacity-60">{t.os.home.hint}</p>
      <nav
        aria-label="Dock"
        className="glass fixed inset-x-4 bottom-4 z-[35] flex items-center justify-around rounded-3xl p-3 shadow-lift"
      >
        {dockIds.map((id) => (
          <button
            key={id}
            type="button"
            onClick={() => {
              play("pop");
              os.open(id);
            }}
            aria-label={t.os.apps[id] ?? id}
          >
            <AppTile id={id} size={54} />
          </button>
        ))}
      </nav>
    </div>
  );
}

export function Desktop() {
  const { t, toggleLang, toggleSound, sound } = useApp();
  const os = useOs();
  const mobile = useIsMobile();
  const [booted, setBooted] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [selected, setSelected] = useState<AppId | null>(null);
  const mobileRef = useRef(mobile);
  mobileRef.current = mobile;

  // Boot screen, then the welcome window on large screens.
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = window.setTimeout(
      () => {
        setBooted(true);
        if (!mobileRef.current) os.open("about");
      },
      reduce ? 0 : 1500,
    );
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Once per visitor, after boot: offer the soundtrack.
  const invite = useRef({ sound, text: t.soundInvite, toggleSound });
  invite.current = { sound, text: t.soundInvite, toggleSound };
  useEffect(() => {
    if (!booted || localStorage.getItem("sound")) return;
    const timer = setTimeout(() => {
      const now = invite.current;
      if (now.sound) return;
      toast(now.text.text, {
        id: "sound-invite",
        duration: 15000,
        action: { label: now.text.action, onClick: () => invite.current.toggleSound() },
      });
    }, 3000);
    return () => clearTimeout(timer);
  }, [booted]);
  useEffect(() => {
    if (sound) toast.dismiss("sound-invite");
  }, [sound]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((open) => !open);
        return;
      }
      const target = e.target;
      if (
        target instanceof HTMLElement &&
        (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))
      )
        return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "l") toggleLang();
      if (e.key === "s") toggleSound();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [toggleLang, toggleSound]);

  return (
    <div
      data-wall={os.wallpaper}
      className="fixed inset-0 overflow-hidden bg-background"
      style={{ touchAction: "manipulation" }}
    >
      <SoundFx />
      <Boot done={booted} />
      <WallpaperLayer kind={os.wallpaper} />
      <MenuBar onSearch={() => setPaletteOpen(true)} />
      <ContextMenu>
        <ContextMenuTrigger asChild>
          <div
            className="absolute inset-0"
            style={{ top: MENUBAR_H }}
            onPointerDown={() => setSelected(null)}
          >
            {mobile ? (
              <MobileHome />
            ) : (
              <>
                <DesktopIcons selected={selected} onSelect={setSelected} />
                <Widget />
                <p className="label-mono absolute bottom-24 left-1/2 hidden -translate-x-1/2 text-[var(--desk-fg)] opacity-50 xl:block">
                  {t.os.desktopHint}
                </p>
              </>
            )}
          </div>
        </ContextMenuTrigger>
        <ContextMenuContent>
          <ContextMenuItem onSelect={() => os.open("terminal")}>
            {t.os.context.terminal}
          </ContextMenuItem>
          <ContextMenuItem onSelect={os.cycleWallpaper}>{t.os.context.wallpaper}</ContextMenuItem>
          <ContextMenuSeparator />
          <ContextMenuItem onSelect={os.closeAll}>{t.os.context.closeAll}</ContextMenuItem>
        </ContextMenuContent>
      </ContextMenu>
      <AnimatePresence>
        {os.wins.map((w) => (
          <WindowFrame key={w.id} win={w} mobile={mobile} />
        ))}
      </AnimatePresence>
      {!mobile && <Dock />}
      <Palette open={paletteOpen} onOpenChange={setPaletteOpen} />
    </div>
  );
}
