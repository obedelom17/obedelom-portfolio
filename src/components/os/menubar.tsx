import {
  Bell,
  Battery,
  BatteryCharging,
  BatteryLow,
  Search,
  SlidersHorizontal,
  Volume2,
  VolumeX,
  Wifi,
  WifiOff,
} from "lucide-react";
import {
  Menubar,
  MenubarContent,
  MenubarItem,
  MenubarMenu,
  MenubarSeparator,
  MenubarShortcut,
  MenubarTrigger,
} from "@/components/ui/menubar";
import { appFor } from "@/lib/apps-meta";
import { useApp } from "@/lib/app-context";
import { useClockFormat, useNow, useT } from "@/lib/i18n-os";
import { MENUBAR_H, useOs } from "@/lib/os";
import { notificationsStore } from "@/lib/os-data";
import { setSetting, useSettings } from "@/lib/settings";
import { useBattery, useOnline } from "@/lib/sysinfo";
import { useSystem } from "@/lib/system";
import { usePortfolio } from "@/hooks/use-portfolio";

const trigger =
  "h-7 rounded-md px-2.5 text-[13px] font-medium data-[state=open]:bg-foreground/10 focus:bg-foreground/10";
const status =
  "flex h-7 items-center justify-center gap-1.5 rounded-md px-1.5 text-[13px] transition-colors hover:bg-foreground/10";
const edit = (command: string) => () => void document.execCommand(command);

function Clock() {
  const now = useNow(1000);
  const f = useClockFormat();
  if (!now) return <span className="tabular-nums">--:--</span>;
  return (
    <span className="whitespace-nowrap tabular-nums">
      <span className="hidden md:inline">{f.date(now)} </span>
      {f.time(now)}
    </span>
  );
}

export function MenuBar() {
  const t = useT();
  const os = useOs();
  const sys = useSystem();
  const s = useSettings();
  const { sound } = useApp();
  const online = useOnline();
  const battery = useBattery();
  const { projects } = usePortfolio();
  const unread = notificationsStore.use().filter((n) => !n.read).length;
  const active = os.wins.find((w) => w.id === os.activeId);
  const project =
    active?.app === "project" ? projects.find((p) => p.id === active.props.projectId) : undefined;
  const appName = active
    ? project
      ? t("Projet", "Project")
      : t(appFor(active.app).name[0], appFor(active.app).name[1])
    : t("Bureau", "Desktop");
  const BatteryIcon = battery?.charging
    ? BatteryCharging
    : battery && battery.level < 20
      ? BatteryLow
      : Battery;
  const fullscreen = () =>
    void (document.fullscreenElement
      ? document.exitFullscreen()
      : document.documentElement.requestFullscreen());

  return (
    <header
      style={{ height: MENUBAR_H }}
      className="glass fixed inset-x-0 top-0 z-40 flex items-center justify-between gap-2 rounded-none border-x-0 border-t-0 px-2 text-foreground"
    >
      <Menubar className="h-auto gap-0 border-0 bg-transparent p-0 shadow-none">
        <MenubarMenu>
          <MenubarTrigger className={`${trigger} px-2`} aria-label="ObedOS">
            <span className="flex h-[18px] w-[18px] items-center justify-center rounded-full border-[3px] border-primary">
              <span className="h-1 w-1 rounded-full bg-primary" />
            </span>
          </MenubarTrigger>
          <MenubarContent className="min-w-60">
            <MenubarItem onSelect={() => os.open("settings", { panel: "about" })}>
              {t("A propos d'ObedOS", "About ObedOS")}
            </MenubarItem>
            <MenubarSeparator />
            <MenubarItem onSelect={() => os.open("settings")}>
              {t("Reglages systeme...", "System Settings...")}
            </MenubarItem>
            <MenubarItem onSelect={() => os.open("appstore")}>
              {t("Logitheque...", "App Store...")}
            </MenubarItem>
            <MenubarSeparator />
            <MenubarItem onSelect={() => os.open("taskmanager")}>
              {t("Forcer a quitter...", "Force Quit...")}
            </MenubarItem>
            <MenubarSeparator />
            <MenubarItem onSelect={sys.sleep}>{t("Mettre en veille", "Sleep")}</MenubarItem>
            <MenubarItem onSelect={sys.restart}>{t("Redemarrer...", "Restart...")}</MenubarItem>
            <MenubarItem onSelect={sys.shutdown}>{t("Eteindre...", "Shut Down...")}</MenubarItem>
            <MenubarSeparator />
            <MenubarItem onSelect={sys.lock}>
              {t("Verrouiller l'ecran", "Lock Screen")}{" "}
              <MenubarShortcut>Ctrl+Alt+L</MenubarShortcut>
            </MenubarItem>
          </MenubarContent>
        </MenubarMenu>
        <span className="mx-1 max-w-[28vw] truncate text-[13px] font-bold">{appName}</span>
        <div className="hidden items-center md:flex">
          <MenubarMenu>
            <MenubarTrigger className={trigger}>{t("Fichier", "File")}</MenubarTrigger>
            <MenubarContent>
              <MenubarItem
                onSelect={() => active && os.open(active.app, active.props, { fresh: true })}
              >
                {t("Nouvelle fenetre", "New Window")}
              </MenubarItem>
              <MenubarItem onSelect={() => active && os.close(active.id)}>
                {t("Fermer la fenetre", "Close Window")} <MenubarShortcut>Alt+W</MenubarShortcut>
              </MenubarItem>
            </MenubarContent>
          </MenubarMenu>
          <MenubarMenu>
            <MenubarTrigger className={trigger}>{t("Edition", "Edit")}</MenubarTrigger>
            <MenubarContent>
              <MenubarItem onSelect={edit("undo")}>{t("Annuler", "Undo")}</MenubarItem>
              <MenubarItem onSelect={edit("redo")}>{t("Retablir", "Redo")}</MenubarItem>
              <MenubarSeparator />
              <MenubarItem onSelect={edit("cut")}>{t("Couper", "Cut")}</MenubarItem>
              <MenubarItem onSelect={edit("copy")}>{t("Copier", "Copy")}</MenubarItem>
              <MenubarItem onSelect={edit("selectAll")}>
                {t("Tout selectionner", "Select All")}
              </MenubarItem>
            </MenubarContent>
          </MenubarMenu>
          <MenubarMenu>
            <MenubarTrigger className={trigger}>{t("Affichage", "View")}</MenubarTrigger>
            <MenubarContent>
              <MenubarItem onSelect={fullscreen}>{t("Plein ecran", "Full Screen")}</MenubarItem>
              <MenubarItem
                onSelect={() => setSetting("theme", s.theme === "dark" ? "light" : "dark")}
              >
                {t("Basculer clair / sombre", "Toggle Light / Dark")}
              </MenubarItem>
              <MenubarSeparator />
              <MenubarItem onSelect={() => sys.setOverlay("mission")}>
                Mission Control <MenubarShortcut>F3</MenubarShortcut>
              </MenubarItem>
              <MenubarItem onSelect={os.minimizeAll}>
                {t("Afficher le bureau", "Show Desktop")}
              </MenubarItem>
            </MenubarContent>
          </MenubarMenu>
          <MenubarMenu>
            <MenubarTrigger className={trigger}>{t("Fenetre", "Window")}</MenubarTrigger>
            <MenubarContent className="min-w-56">
              <MenubarItem onSelect={() => active && os.minimize(active.id)}>
                {t("Reduire", "Minimize")} <MenubarShortcut>Alt+M</MenubarShortcut>
              </MenubarItem>
              <MenubarItem onSelect={() => active && os.toggleMax(active.id)}>
                {t("Agrandir", "Zoom")} <MenubarShortcut>Alt+Entree</MenubarShortcut>
              </MenubarItem>
              <MenubarItem onSelect={() => active && os.snapTo(active.id, "left")}>
                {t("Moitie gauche", "Tile Left")} <MenubarShortcut>Alt+←</MenubarShortcut>
              </MenubarItem>
              <MenubarItem onSelect={() => active && os.snapTo(active.id, "right")}>
                {t("Moitie droite", "Tile Right")} <MenubarShortcut>Alt+→</MenubarShortcut>
              </MenubarItem>
              <MenubarSeparator />
              {os.wins.length === 0 && (
                <MenubarItem disabled>{t("Aucune fenetre", "No windows")}</MenubarItem>
              )}
              {os.wins.slice(0, 12).map((w) => (
                <MenubarItem key={w.id} onSelect={() => os.focus(w.id)}>
                  {w.title ?? t(appFor(w.app).name[0], appFor(w.app).name[1])}
                </MenubarItem>
              ))}
            </MenubarContent>
          </MenubarMenu>
          <MenubarMenu>
            <MenubarTrigger className={trigger}>{t("Aide", "Help")}</MenubarTrigger>
            <MenubarContent>
              <MenubarItem onSelect={() => os.open("settings", { panel: "keyboard" })}>
                {t("Raccourcis clavier", "Keyboard Shortcuts")}
              </MenubarItem>
              <MenubarItem onSelect={() => os.open("about")}>
                {t("A propos d'Obed", "About Obed")}
              </MenubarItem>
              <MenubarItem onSelect={() => os.open("contact")}>
                {t("Contacter Obed", "Contact Obed")}
              </MenubarItem>
            </MenubarContent>
          </MenubarMenu>
        </div>
      </Menubar>
      <div className="flex items-center">
        <button
          type="button"
          onClick={() => os.open("settings", { panel: "wifi" })}
          aria-label="Wi-Fi"
          className={`${status} hidden sm:flex`}
        >
          {s.wifi && !s.airplane && online.online ? (
            <Wifi className="h-4 w-4" />
          ) : (
            <WifiOff className="h-4 w-4 text-muted-foreground" />
          )}
        </button>
        {battery && (
          <button
            type="button"
            onClick={() => os.open("settings", { panel: "battery" })}
            aria-label="Battery"
            className={`${status} hidden sm:flex`}
          >
            <BatteryIcon className="h-4 w-4" />
            <span className="text-xs tabular-nums">{battery.level}%</span>
          </button>
        )}
        <button
          type="button"
          onClick={() => os.open("settings", { panel: "sound" })}
          aria-label="Sound"
          className={`${status} hidden sm:flex`}
        >
          {sound && s.volume > 0 ? (
            <Volume2 className="h-4 w-4" />
          ) : (
            <VolumeX className="h-4 w-4 text-muted-foreground" />
          )}
        </button>
        <button
          type="button"
          onClick={() => sys.toggleOverlay("spotlight")}
          aria-label={t("Rechercher", "Search")}
          className={status}
        >
          <Search className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => sys.toggleOverlay("control")}
          aria-label={t("Centre de controle", "Control Center")}
          className={status}
        >
          <SlidersHorizontal className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => sys.toggleOverlay("notifications")}
          aria-label="Notifications"
          className={`${status} relative`}
        >
          <Bell className="h-4 w-4" />
          {unread > 0 && (
            <span className="absolute right-0.5 top-0.5 h-2 w-2 rounded-full bg-destructive" />
          )}
          <Clock />
        </button>
      </div>
    </header>
  );
}
