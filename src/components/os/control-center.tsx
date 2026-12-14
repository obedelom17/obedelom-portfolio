import { motion } from "motion/react";
import {
  Bluetooth,
  Bell,
  BellOff,
  Lock,
  Maximize,
  Moon,
  Plane,
  Sun,
  Sunset,
  Volume2,
  VolumeX,
  Wifi,
  WifiOff,
} from "lucide-react";
import { Slider } from "@/components/ui/slider";
import { useApp } from "@/lib/app-context";
import { useT } from "@/lib/i18n-os";
import { setSetting, useSettings } from "@/lib/settings";
import { useOnline } from "@/lib/sysinfo";
import { useSystem } from "@/lib/system";

function Tile({
  icon,
  label,
  sub,
  on,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  sub?: string;
  on: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      className="flex items-center gap-3 rounded-2xl bg-foreground/5 p-3 text-left transition-colors hover:bg-foreground/10"
    >
      <span
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-colors ${on ? "bg-primary text-primary-foreground" : "bg-foreground/15"}`}
      >
        {icon}
      </span>
      <span className="min-w-0">
        <span className="block truncate text-[13px] font-semibold">{label}</span>
        {sub && <span className="block truncate text-xs text-muted-foreground">{sub}</span>}
      </span>
    </button>
  );
}

export function ControlCenter() {
  const t = useT();
  const s = useSettings();
  const sys = useSystem();
  const { sound, toggleSound } = useApp();
  const online = useOnline();
  const wifiOn = s.wifi && !s.airplane;
  const dark = s.theme === "dark";
  const fullscreen = () =>
    void (document.fullscreenElement
      ? document.exitFullscreen()
      : document.documentElement.requestFullscreen());

  return (
    <>
      <div className="fixed inset-0 z-[43]" onClick={sys.closeOverlay} />
      <motion.div
        initial={{ opacity: 0, y: -14, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: -10, scale: 0.97 }}
        transition={{ type: "spring", stiffness: 380, damping: 30 }}
        style={{ transformOrigin: "top right" }}
        className="glass-strong fixed right-2 top-10 z-[44] w-[min(340px,calc(100vw-1rem))] rounded-3xl p-3 shadow-lift"
      >
        <div className="grid grid-cols-2 gap-2">
          <Tile
            on={wifiOn}
            icon={wifiOn ? <Wifi className="h-4 w-4" /> : <WifiOff className="h-4 w-4" />}
            label="Wi-Fi"
            sub={
              wifiOn
                ? online.online
                  ? t("Connecte", "Connected")
                  : t("Hors ligne", "Offline")
                : t("Desactive", "Off")
            }
            onClick={() => setSetting("wifi", !s.wifi)}
          />
          <Tile
            on={s.bluetooth && !s.airplane}
            icon={<Bluetooth className="h-4 w-4" />}
            label="Bluetooth"
            sub={s.bluetooth ? t("Active", "On") : t("Desactive", "Off")}
            onClick={() => setSetting("bluetooth", !s.bluetooth)}
          />
          <Tile
            on={s.airplane}
            icon={<Plane className="h-4 w-4" />}
            label={t("Mode avion", "Airplane")}
            onClick={() => setSetting("airplane", !s.airplane)}
          />
          <Tile
            on={s.dnd}
            icon={s.dnd ? <BellOff className="h-4 w-4" /> : <Bell className="h-4 w-4" />}
            label={t("Ne pas deranger", "Do Not Disturb")}
            onClick={() => setSetting("dnd", !s.dnd)}
          />
          <Tile
            on={dark}
            icon={dark ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
            label={t("Mode sombre", "Dark Mode")}
            sub={dark ? t("Active", "On") : t("Desactive", "Off")}
            onClick={() => setSetting("theme", dark ? "light" : "dark")}
          />
          <Tile
            on={s.nightShift}
            icon={<Sunset className="h-4 w-4" />}
            label="Night Shift"
            onClick={() => setSetting("nightShift", !s.nightShift)}
          />
        </div>
        <div className="mt-2 space-y-3 rounded-2xl bg-foreground/5 p-3">
          <div>
            <p className="mb-2 flex items-center gap-2 text-xs font-semibold">
              <Sun className="h-3.5 w-3.5" /> {t("Luminosite", "Brightness")}
            </p>
            <Slider
              min={30}
              max={100}
              step={1}
              value={[s.brightness]}
              onValueChange={([v]) => setSetting("brightness", v ?? 100)}
              aria-label={t("Luminosite", "Brightness")}
            />
          </div>
          <div>
            <p className="mb-2 flex items-center justify-between text-xs font-semibold">
              <span className="flex items-center gap-2">
                {sound ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}{" "}
                {t("Son", "Sound")}
              </span>
              <button
                type="button"
                onClick={toggleSound}
                className="rounded-full bg-foreground/10 px-2 py-0.5 text-[11px] hover:bg-foreground/20"
              >
                {sound ? t("Couper", "Mute") : t("Activer", "Unmute")}
              </button>
            </p>
            <Slider
              min={0}
              max={100}
              step={1}
              value={[s.volume]}
              onValueChange={([v]) => setSetting("volume", v ?? 0)}
              aria-label={t("Volume", "Volume")}
            />
          </div>
        </div>
        <div className="mt-2 grid grid-cols-2 gap-2">
          <Tile
            on={false}
            icon={<Maximize className="h-4 w-4" />}
            label={t("Plein ecran", "Full Screen")}
            onClick={fullscreen}
          />
          <Tile
            on={false}
            icon={<Lock className="h-4 w-4" />}
            label={t("Verrouiller", "Lock")}
            onClick={sys.lock}
          />
        </div>
      </motion.div>
    </>
  );
}
