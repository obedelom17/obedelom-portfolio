import { AnimatePresence } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import { SoundFx } from "@/components/fx/sound-fx";
import { usePortfolio } from "@/hooks/use-portfolio";
import { useIsMobile } from "@/hooks/use-mobile";
import { useApp } from "@/lib/app-context";
import { appFor } from "@/lib/apps-meta";
import { ringtone } from "@/lib/beep";
import { useT } from "@/lib/i18n-os";
import { insets, MENUBAR_H } from "@/lib/layout";
import { OsProvider, useOs, type Snap } from "@/lib/os";
import { alarmsStore } from "@/lib/os-data";
import { ACCENTS, setSetting, useSettings, WALLPAPERS } from "@/lib/settings";
import { hydrateStores } from "@/lib/store";
import { SystemProvider, useSystem } from "@/lib/system";
import { seedPortfolio, vfs, vfsStore } from "@/lib/vfs";
import { AppIcon } from "./app-icon";
import { Banners } from "./banners";
import { ControlCenter } from "./control-center";
import { DesktopIcons } from "./desktop-icons";
import { Dock } from "./dock";
import { Launchpad } from "./launchpad";
import { MenuBar } from "./menubar";
import { MissionControl } from "./mission-control";
import { NotificationCenter } from "./notification-center";
import { BootScreen, DarkScreen, LockScreen } from "./power-screens";
import { PromptProvider } from "./prompt";
import { Spotlight } from "./spotlight";
import { isLightWallpaper, Wallpaper } from "./wallpaper";
import { SnapPreview, WindowFrame } from "./window";

/** Writes the user's settings onto the page: theme, accent colour, text size, motion. */
function useApplySettings() {
  const s = useSettings();
  useEffect(() => {
    const root = document.documentElement;
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      root.dataset["theme"] = s.theme === "auto" ? (media.matches ? "dark" : "light") : s.theme;
    };
    apply();
    media.addEventListener("change", apply);
    const accent = ACCENTS[s.accent].value;
    root.style.setProperty("--primary", accent);
    root.style.setProperty("--ring", accent);
    root.style.fontSize = `${16 * s.fontScale}px`;
    root.dataset["contrast"] = s.highContrast ? "high" : "normal";
    root.dataset["glass"] = s.transparency ? "on" : "off";
    root.dataset["motion"] = s.motion;
    return () => media.removeEventListener("change", apply);
  }, [s.theme, s.accent, s.fontScale, s.highContrast, s.transparency, s.motion]);
  useEffect(
    () => () => {
      const root = document.documentElement;
      ["theme", "contrast", "glass", "motion"].forEach((k) => delete root.dataset[k]);
      root.style.removeProperty("--primary");
      root.style.removeProperty("--ring");
      root.style.fontSize = "";
    },
    [],
  );
}

function useAlarms() {
  const sys = useSystem();
  const t = useT();
  const alarms = alarmsStore.use();
  const ref = useRef(alarms);
  ref.current = alarms;
  useEffect(() => {
    const id = window.setInterval(() => {
      const now = new Date();
      const hhmm = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
      const stamp = `${now.toDateString()} ${hhmm}`;
      ref.current.forEach((a) => {
        if (
          !a.on ||
          a.time !== hhmm ||
          a.lastFired === stamp ||
          (a.days.length > 0 && !a.days.includes(now.getDay()))
        )
          return;
        alarmsStore.set((list) =>
          list.map((x) => (x.id === a.id ? { ...x, lastFired: stamp, on: x.days.length > 0 } : x)),
        );
        sys.notify({ title: a.label || t("Alarme", "Alarm"), body: hhmm, app: "clock" });
        ringtone();
      });
    }, 5000);
    return () => window.clearInterval(id);
  }, [sys, t]);
}

function useShortcuts() {
  const os = useOs();
  const sys = useSystem();
  useEffect(() => {
    if (sys.power !== "on") return;
    const onKey = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;
      const key = e.key.toLowerCase();
      const active = os.activeId;
      if ((mod && key === "k") || (e.ctrlKey && e.code === "Space")) {
        e.preventDefault();
        return sys.toggleOverlay("spotlight");
      }
      if (e.key === "F3" || (e.ctrlKey && e.altKey && e.key === "ArrowUp")) {
        e.preventDefault();
        return sys.toggleOverlay("mission");
      }
      if (e.key === "F4") {
        e.preventDefault();
        return sys.toggleOverlay("launchpad");
      }
      if (e.ctrlKey && e.altKey && key === "l") {
        e.preventDefault();
        return sys.lock();
      }
      if (e.key === "Escape" && sys.overlay) return sys.closeOverlay();
      if (!e.altKey || !active) return;
      if (key === "w") os.close(active);
      else if (key === "m") os.minimize(active);
      else if (e.key === "Enter") os.toggleMax(active);
      else if (e.key === "ArrowLeft") os.snapTo(active, "left");
      else if (e.key === "ArrowRight") os.snapTo(active, "right");
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [os, sys]);
}

function MobileBar() {
  const os = useOs();
  const t = useT();
  return (
    <nav
      aria-label="Dock"
      className="glass-strong fixed inset-x-4 bottom-4 z-[35] flex items-center justify-around rounded-3xl p-3 shadow-lift"
    >
      {["about", "projects", "files", "terminal", "settings"].map((id) => (
        <button
          key={id}
          type="button"
          onClick={() => os.open(id)}
          aria-label={t(appFor(id).name[0], appFor(id).name[1])}
        >
          <AppIcon id={id} size={50} />
        </button>
      ))}
    </nav>
  );
}

function Desktop() {
  const os = useOs();
  const sys = useSystem();
  const s = useSettings();
  const t = useT();
  const { tr } = useApp();
  const mobile = useIsMobile();
  const { projects } = usePortfolio();
  const [snap, setSnap] = useState<Snap | "max" | null>(null);
  const welcomed = useRef(false);

  useEffect(() => {
    seedPortfolio(
      projects.map((p) => ({ id: p.id, title: p.title, description: tr(p.description) })),
    );
  }, [projects, tr]);

  // First arrival of the session: greet the visitor and show who Obed is.
  useEffect(() => {
    if (sys.power !== "on" || welcomed.current) return;
    welcomed.current = true;
    if (!mobile && os.wins.length === 0) os.open("about");
    window.setTimeout(
      () =>
        sys.notify({
          title: t("Bienvenue sur ObedOS", "Welcome to ObedOS"),
          body: t(
            "Ctrl+K pour tout rechercher. Clic droit sur le bureau pour plus d'options.",
            "Press Ctrl+K to search everything. Right-click the desktop for more.",
          ),
          app: "about",
        }),
      1600,
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sys.power]);

  const ins = insets(s);
  const light = isLightWallpaper(s.wallpaper);
  const cycle = () =>
    setSetting(
      "wallpaper",
      WALLPAPERS[
        (WALLPAPERS.indexOf(s.wallpaper as (typeof WALLPAPERS)[number]) + 1) % WALLPAPERS.length
      ] ?? "aurora",
    );
  const arrange = () =>
    Object.values(vfsStore.get())
      .filter((n) => n.parent === "desktop")
      .forEach((n) => n.meta && vfs.setMeta(n.id, { x: -1, y: -1 }));

  return (
    <div
      className="os-root fixed inset-0 overflow-hidden"
      style={{ ["--desk-fg" as string]: light ? "oklch(0.17 0.02 155)" : "white" }}
    >
      <Wallpaper id={s.wallpaper} />
      <MenuBar />
      <ContextMenu>
        <ContextMenuTrigger asChild>
          <div
            className="absolute inset-x-0 bottom-0"
            style={{ top: MENUBAR_H, left: ins.left, right: ins.right }}
            onPointerDown={() => window.dispatchEvent(new Event("desktop-clear"))}
          >
            {mobile ? null : s.desktopIcons && <DesktopIcons />}
          </div>
        </ContextMenuTrigger>
        <ContextMenuContent>
          <ContextMenuItem
            onSelect={() => vfs.mkdir("desktop", t("Nouveau dossier", "New Folder"))}
          >
            {t("Nouveau dossier", "New Folder")}
          </ContextMenuItem>
          <ContextMenuItem
            onSelect={() => vfs.writeText("desktop", t("Sans titre.txt", "Untitled.txt"), "")}
          >
            {t("Nouveau fichier texte", "New Text File")}
          </ContextMenuItem>
          <ContextMenuSeparator />
          <ContextMenuItem onSelect={cycle}>
            {t("Changer le fond d'ecran", "Change Wallpaper")}
          </ContextMenuItem>
          <ContextMenuItem onSelect={() => os.open("settings", { panel: "display" })}>
            {t("Reglages d'affichage...", "Display Settings...")}
          </ContextMenuItem>
          <ContextMenuSeparator />
          <ContextMenuItem onSelect={() => os.open("terminal")}>
            {t("Ouvrir un terminal", "Open Terminal")}
          </ContextMenuItem>
          <ContextMenuItem
            onSelect={() => os.open("files", { dir: "desktop" }, { key: "dir-desktop" })}
          >
            {t("Ouvrir le dossier Bureau", "Open Desktop Folder")}
          </ContextMenuItem>
          <ContextMenuItem onSelect={arrange}>
            {t("Reorganiser les icones", "Arrange Icons")}
          </ContextMenuItem>
        </ContextMenuContent>
      </ContextMenu>
      {mobile && !os.wins.some((w) => !w.minimized) && <Launchpad home />}
      <AnimatePresence>
        {os.wins.map((w) => (
          <WindowFrame key={w.id} win={w} mobile={mobile} onSnapPreview={setSnap} />
        ))}
      </AnimatePresence>
      <AnimatePresence>{snap && <SnapPreview snap={snap} />}</AnimatePresence>
      {mobile ? <MobileBar /> : <Dock />}
      <Banners />
      <AnimatePresence>
        {sys.overlay === "launchpad" && <Launchpad key="lp" />}
        {sys.overlay === "mission" && <MissionControl key="mc" />}
        {sys.overlay === "spotlight" && <Spotlight key="sp" />}
        {sys.overlay === "control" && <ControlCenter key="cc" />}
        {sys.overlay === "notifications" && <NotificationCenter key="nc" />}
      </AnimatePresence>
    </div>
  );
}

function Screens() {
  const sys = useSystem();
  const s = useSettings();
  useAlarms();
  useShortcuts();
  const tint = useMemo(() => Math.max(0, (100 - s.brightness) / 100) * 0.78, [s.brightness]);
  return (
    <>
      <SoundFx />
      {(sys.power === "on" ||
        sys.power === "locked" ||
        sys.power === "sleeping" ||
        sys.power === "restarting") && <Desktop />}
      <AnimatePresence>{sys.power === "locked" && <LockScreen key="lock" />}</AnimatePresence>
      <AnimatePresence>{sys.power === "booting" && <BootScreen key="boot" />}</AnimatePresence>
      {(sys.power === "sleeping" || sys.power === "off" || sys.power === "restarting") && (
        <DarkScreen mode={sys.power} />
      )}
      {s.nightShift && (
        <div
          aria-hidden
          className="pointer-events-none fixed inset-0 z-[119] bg-amber-400/20 mix-blend-multiply"
        />
      )}
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 z-[120] bg-black"
        style={{ opacity: tint }}
      />
    </>
  );
}

function Inner() {
  const os = useOs();
  return (
    <SystemProvider onRestart={os.closeAll}>
      <PromptProvider>
        <Screens />
      </PromptProvider>
    </SystemProvider>
  );
}

export function Shell() {
  useApplySettings();
  useEffect(() => {
    hydrateStores();
    toast.dismiss();
  }, []);
  return (
    <OsProvider>
      <Inner />
    </OsProvider>
  );
}
