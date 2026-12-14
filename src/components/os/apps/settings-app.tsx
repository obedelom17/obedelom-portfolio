import { motion } from "motion/react";
import { Check, Copy, Search } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { useApp } from "@/lib/app-context";
import { beep } from "@/lib/beep";
import { blobs } from "@/lib/idb";
import { useClockFormat, useNow, useT } from "@/lib/i18n-os";
import { useWin } from "@/lib/os";
import {
  ACCENTS,
  defaultSettings,
  settingsStore,
  setSetting,
  useSettings,
  WALLPAPERS,
  type AccentId,
} from "@/lib/settings";
import { SETTINGS_PANELS } from "@/lib/settings-panels";
import { uid } from "@/lib/store";
import { useBattery, useOnline } from "@/lib/sysinfo";
import { useSystem } from "@/lib/system";
import { formatSize, kindOf, vfs, vfsStore } from "@/lib/vfs";
import { notificationsStore } from "@/lib/os-data";
import { usePrompt } from "../prompt";
import { Wallpaper } from "../wallpaper";

function Row({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-border py-3.5">
      <div className="min-w-0">
        <p className="text-sm font-semibold">{label}</p>
        {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

function Seg<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: [T, string][];
  onChange: (v: T) => void;
}) {
  return (
    <div className="flex rounded-lg bg-secondary p-0.5">
      {options.map(([v, label]) => (
        <button
          key={v}
          type="button"
          aria-pressed={value === v}
          onClick={() => onChange(v)}
          className={`rounded-md px-3 py-1 text-xs font-semibold transition-colors ${value === v ? "bg-primary text-primary-foreground shadow" : "text-muted-foreground hover:text-foreground"}`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

const Btn = ({
  children,
  onClick,
  danger = false,
}: {
  children: ReactNode;
  onClick: () => void;
  danger?: boolean;
}) => (
  <button
    type="button"
    onClick={onClick}
    className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${danger ? "bg-destructive text-destructive-foreground" : "bg-secondary hover:bg-foreground/15"}`}
  >
    {children}
  </button>
);

function Card({ children }: { children: ReactNode }) {
  return <div className="rounded-2xl border border-border bg-card p-4">{children}</div>;
}

function Meter({ value, label }: { value: number; label: string }) {
  return (
    <div>
      <div className="h-2.5 overflow-hidden rounded-full bg-secondary">
        <motion.div
          className="h-full rounded-full bg-primary"
          initial={{ width: 0 }}
          animate={{ width: `${Math.min(100, value)}%` }}
          transition={{ type: "spring", stiffness: 120, damping: 20 }}
        />
      </div>
      <p className="mt-1.5 text-xs text-muted-foreground">{label}</p>
    </div>
  );
}

function usePermission(name: string) {
  const [state, setState] = useState<string>("?");
  useEffect(() => {
    let status: PermissionStatus | undefined;
    const update = () => status && setState(status.state);
    navigator.permissions
      ?.query({ name: name as PermissionName })
      .then((s) => {
        status = s;
        update();
        s.addEventListener("change", update);
      })
      .catch(() => setState("n/a"));
    return () => status?.removeEventListener("change", update);
  }, [name]);
  return state;
}

function Panel({ id }: { id: string }) {
  const t = useT();
  const s = useSettings();
  const sys = useSystem();
  const { lang, toggleLang, sound, toggleSound } = useApp();
  const online = useOnline();
  const battery = useBattery();
  const { ask, confirm } = usePrompt();
  const f = useClockFormat();
  const now = useNow(1000);
  const [latency, setLatency] = useState<number | null>(null);
  const [devices, setDevices] = useState<string[]>([]);
  const [btMsg, setBtMsg] = useState("");
  const [checking, setChecking] = useState(false);
  const [checked, setChecked] = useState(false);
  const [copied, setCopied] = useState(false);
  const [quota, setQuota] = useState<{ usage: number; quota: number } | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const tree = vfsStore.use();
  const cam = usePermission("camera");
  const mic = usePermission("microphone");
  const geo = usePermission("geolocation");
  const notif = usePermission("notifications");

  useEffect(() => {
    if (id === "storage")
      void navigator.storage
        ?.estimate?.()
        .then((e) => setQuota({ usage: e.usage ?? 0, quota: e.quota ?? 0 }));
  }, [id, tree]);

  const timezones = useMemo(() => {
    const list = (
      Intl as unknown as { supportedValuesOf?: (k: string) => string[] }
    ).supportedValuesOf?.("timeZone");
    return list?.length
      ? list
      : ["Africa/Lome", "Europe/Paris", "America/New_York", "Asia/Tokyo", "UTC"];
  }, []);

  const info = useMemo(() => {
    if (id !== "about") return [] as [string, string][];
    const nav = navigator as Navigator & {
      deviceMemory?: number;
      userAgentData?: { brands?: { brand: string }[]; platform?: string };
    };
    const brand =
      nav.userAgentData?.brands
        ?.filter((b) => !/not.a.brand/i.test(b.brand))
        .map((b) => b.brand)
        .join(", ") ||
      nav.userAgent.split(" ").slice(-1)[0] ||
      "";
    return [
      ["ObedOS", "1.0 (Obed)"],
      [t("Navigateur", "Browser"), brand],
      [t("Plateforme", "Platform"), nav.userAgentData?.platform ?? nav.platform],
      [
        t("Processeur", "Processor"),
        `${nav.hardwareConcurrency ?? "?"} ${t("coeurs logiques", "logical cores")}`,
      ],
      [
        t("Memoire", "Memory"),
        nav.deviceMemory ? `${nav.deviceMemory} GB` : t("Non communiquee", "Not reported"),
      ],
      [t("Ecran", "Display"), `${screen.width} x ${screen.height} @${window.devicePixelRatio}x`],
      [t("Langue", "Language"), nav.language],
      [t("Fuseau horaire", "Time zone"), Intl.DateTimeFormat().resolvedOptions().timeZone],
    ] as [string, string][];
  }, [id, t]);

  const pingNow = async () => {
    const start = performance.now();
    try {
      await fetch(`/?ping=${Date.now()}`, { method: "HEAD", cache: "no-store" });
      setLatency(Math.round(performance.now() - start));
    } catch {
      setLatency(-1);
    }
  };

  const scanBluetooth = async () => {
    const bt = (
      navigator as Navigator & {
        bluetooth?: { requestDevice: (o: unknown) => Promise<{ name?: string; id: string }> };
      }
    ).bluetooth;
    if (!bt)
      return setBtMsg(
        t(
          "Le Bluetooth web n'est pas disponible dans ce navigateur (utilise Chrome ou Edge).",
          "Web Bluetooth is not available in this browser (use Chrome or Edge).",
        ),
      );
    try {
      const d = await bt.requestDevice({ acceptAllDevices: true });
      setDevices((list) => [...new Set([...list, d.name || d.id])]);
      setBtMsg("");
    } catch {
      setBtMsg(t("Aucun appareil selectionne.", "No device selected."));
    }
  };

  const uploadWallpaper = async (file: File) => {
    const key = uid();
    await blobs.put(key, file);
    setSetting("wallpaper", `custom:${key}`);
  };

  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    Object.values(tree).forEach(
      (n) => n.parent && !n.trashed && (c[kindOf(n)] = (c[kindOf(n)] ?? 0) + 1),
    );
    return c;
  }, [tree]);

  switch (id) {
    case "wifi":
      return (
        <>
          <Row
            label="Wi-Fi"
            hint={t(
              "Active ou coupe la connexion simulee du systeme",
              "Turns the system connection on or off",
            )}
          >
            <Switch checked={s.wifi} onCheckedChange={(v) => setSetting("wifi", v)} />
          </Row>
          <Card>
            <p className="text-sm font-semibold">
              {online.online && s.wifi && !s.airplane
                ? t("Connecte a Internet", "Connected to the Internet")
                : t("Hors ligne", "Offline")}
            </p>
            <dl className="mt-3 grid grid-cols-2 gap-3 text-sm">
              <div>
                <dt className="text-xs text-muted-foreground">
                  {t("Type de connexion", "Connection type")}
                </dt>
                <dd className="font-semibold uppercase">
                  {online.type ?? t("Inconnu", "Unknown")}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">
                  {t("Debit estime", "Estimated speed")}
                </dt>
                <dd className="font-semibold">
                  {online.downlink ? `${online.downlink} Mb/s` : "--"}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">{t("Latence", "Latency")}</dt>
                <dd className="font-semibold">
                  {latency === null ? "--" : latency < 0 ? t("Echec", "Failed") : `${latency} ms`}
                </dd>
              </div>
            </dl>
            <div className="mt-4">
              <Btn onClick={pingNow}>{t("Tester la latence", "Test latency")}</Btn>
            </div>
          </Card>
          <Row label={t("Mode avion", "Airplane mode")}>
            <Switch checked={s.airplane} onCheckedChange={(v) => setSetting("airplane", v)} />
          </Row>
        </>
      );
    case "bluetooth":
      return (
        <>
          <Row label="Bluetooth">
            <Switch checked={s.bluetooth} onCheckedChange={(v) => setSetting("bluetooth", v)} />
          </Row>
          <Card>
            <p className="text-sm font-semibold">{t("Appareils", "Devices")}</p>
            {devices.length === 0 ? (
              <p className="mt-2 text-sm text-muted-foreground">
                {t(
                  "Aucun appareil associe dans cette session.",
                  "No device paired in this session.",
                )}
              </p>
            ) : (
              <ul className="mt-2 space-y-1 text-sm">
                {devices.map((d) => (
                  <li key={d} className="rounded-lg bg-secondary px-3 py-2">
                    {d}
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-4">
              <Btn onClick={scanBluetooth}>
                {t("Rechercher un appareil", "Search for a device")}
              </Btn>
            </div>
            {btMsg && <p className="mt-3 text-xs text-muted-foreground">{btMsg}</p>}
          </Card>
        </>
      );
    case "display":
      return (
        <>
          <Row label={t("Theme", "Theme")}>
            <Seg
              value={s.theme}
              onChange={(v) => setSetting("theme", v)}
              options={[
                ["light", t("Clair", "Light")],
                ["dark", t("Sombre", "Dark")],
                ["auto", "Auto"],
              ]}
            />
          </Row>
          <div className="border-b border-border py-3.5">
            <p className="text-sm font-semibold">{t("Couleur d'accent", "Accent colour")}</p>
            <div className="mt-3 flex flex-wrap gap-3">
              {(Object.keys(ACCENTS) as AccentId[]).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setSetting("accent", k)}
                  aria-label={ACCENTS[k].label[lang === "fr" ? 0 : 1]}
                  aria-pressed={s.accent === k}
                  style={{ background: ACCENTS[k].value }}
                  className={`flex h-8 w-8 items-center justify-center rounded-full ring-offset-2 ring-offset-background transition-transform hover:scale-110 ${s.accent === k ? "ring-2 ring-foreground" : ""}`}
                >
                  {s.accent === k && <Check className="h-4 w-4 text-white" />}
                </button>
              ))}
            </div>
          </div>
          <Row
            label={t("Transparence", "Transparency")}
            hint={t("Effets de verre depoli", "Frosted glass effects")}
          >
            <Switch
              checked={s.transparency}
              onCheckedChange={(v) => setSetting("transparency", v)}
            />
          </Row>
          <Row label={t("Animations", "Animations")}>
            <Seg
              value={s.motion}
              onChange={(v) => setSetting("motion", v)}
              options={[
                ["full", t("Completes", "Full")],
                ["reduced", t("Reduites", "Reduced")],
              ]}
            />
          </Row>
          <div className="border-b border-border py-3.5">
            <p className="mb-3 text-sm font-semibold">
              {t("Luminosite", "Brightness")} - {s.brightness}%
            </p>
            <Slider
              min={30}
              max={100}
              value={[s.brightness]}
              onValueChange={([v]) => setSetting("brightness", v ?? 100)}
              aria-label="Brightness"
            />
          </div>
          <Row
            label="Night Shift"
            hint={t("Teinte chaude pour le soir", "Warm tint for the evening")}
          >
            <Switch checked={s.nightShift} onCheckedChange={(v) => setSetting("nightShift", v)} />
          </Row>
          <Row label={t("Resolution", "Resolution")}>
            <span className="text-sm text-muted-foreground">
              {screen.width} x {screen.height} - {window.innerWidth} x {window.innerHeight}{" "}
              {t("visible", "visible")}
            </span>
          </Row>
        </>
      );
    case "wallpaper":
      return (
        <>
          <input
            ref={fileInput}
            type="file"
            accept="image/*"
            hidden
            onChange={(e) => e.target.files?.[0] && void uploadWallpaper(e.target.files[0])}
          />
          <div className="grid grid-cols-2 gap-4 @xl:grid-cols-3">
            {WALLPAPERS.map((w) => (
              <button
                key={w}
                type="button"
                aria-pressed={s.wallpaper === w}
                onClick={() => setSetting("wallpaper", w)}
                className="group text-left"
              >
                <span
                  className={`relative block aspect-video overflow-hidden rounded-xl border-2 transition-all ${s.wallpaper === w ? "border-primary shadow-glow" : "border-border group-hover:border-primary/50"}`}
                >
                  <Wallpaper id={w} preview />
                </span>
                <span className="label-mono mt-1.5 block capitalize text-muted-foreground">
                  {w}
                </span>
              </button>
            ))}
            <button
              type="button"
              onClick={() => fileInput.current?.click()}
              className="flex aspect-video items-center justify-center self-start rounded-xl border-2 border-dashed border-border text-sm font-semibold text-muted-foreground transition-colors hover:border-primary hover:text-primary"
            >
              {t("Importer une image", "Import an image")}
            </button>
            {s.wallpaper.startsWith("custom:") && (
              <span className="relative block aspect-video overflow-hidden rounded-xl border-2 border-primary">
                <Wallpaper id={s.wallpaper} preview />
              </span>
            )}
          </div>
        </>
      );
    case "dock":
      return (
        <>
          <Row label={t("Position du Dock", "Dock position")}>
            <Seg
              value={s.dockPosition}
              onChange={(v) => setSetting("dockPosition", v)}
              options={[
                ["left", t("Gauche", "Left")],
                ["bottom", t("Bas", "Bottom")],
                ["right", t("Droite", "Right")],
              ]}
            />
          </Row>
          <div className="border-b border-border py-3.5">
            <p className="mb-3 text-sm font-semibold">
              {t("Taille du Dock", "Dock size")} - {s.dockSize}px
            </p>
            <Slider
              min={36}
              max={72}
              value={[s.dockSize]}
              onValueChange={([v]) => setSetting("dockSize", v ?? 52)}
              aria-label="Dock size"
            />
          </div>
          <Row label={t("Agrandissement", "Magnification")}>
            <Switch checked={s.dockMagnify} onCheckedChange={(v) => setSetting("dockMagnify", v)} />
          </Row>
          <Row label={t("Masquer automatiquement", "Automatically hide")}>
            <Switch
              checked={s.dockAutohide}
              onCheckedChange={(v) => setSetting("dockAutohide", v)}
            />
          </Row>
          <Row label={t("Icones du bureau", "Desktop icons")}>
            <Switch
              checked={s.desktopIcons}
              onCheckedChange={(v) => setSetting("desktopIcons", v)}
            />
          </Row>
          <Row
            label={t("Aimantation des fenetres", "Window snapping")}
            hint={t("Glisse une fenetre vers un bord de l'ecran", "Drag a window to a screen edge")}
          >
            <Switch checked={s.snap} onCheckedChange={(v) => setSetting("snap", v)} />
          </Row>
          <Row label={t("Dock par defaut", "Default Dock")}>
            <Btn
              onClick={() => {
                setSetting("pinned", defaultSettings.pinned);
                setSetting("removedApps", []);
              }}
            >
              {t("Reinitialiser", "Reset")}
            </Btn>
          </Row>
        </>
      );
    case "sound":
      return (
        <>
          <Row
            label={t("Musique d'ambiance", "Ambient music")}
            hint={t("Bande-son du portfolio et effets", "Portfolio soundtrack and effects")}
          >
            <Switch checked={sound} onCheckedChange={() => toggleSound()} />
          </Row>
          <Row
            label={t("Sons du systeme", "System sounds")}
            hint={t(
              "Clics, ouverture de fenetres, notifications",
              "Clicks, window opening, notifications",
            )}
          >
            <Switch checked={s.uiSounds} onCheckedChange={(v) => setSetting("uiSounds", v)} />
          </Row>
          <div className="border-b border-border py-3.5">
            <p className="mb-3 text-sm font-semibold">
              {t("Volume des applications", "App volume")} - {s.volume}%
            </p>
            <Slider
              min={0}
              max={100}
              value={[s.volume]}
              onValueChange={([v]) => setSetting("volume", v ?? 0)}
              aria-label="Volume"
            />
          </div>
          <Row label={t("Tester le son", "Test sound")}>
            <Btn onClick={() => beep(660, 0.3, (s.volume / 100) * 0.3)}>
              {t("Jouer un bip", "Play a beep")}
            </Btn>
          </Row>
        </>
      );
    case "notifications":
      return (
        <>
          <Row
            label={t("Ne pas deranger", "Do Not Disturb")}
            hint={t("Masque les bannieres, garde l'historique", "Hides banners, keeps the history")}
          >
            <Switch checked={s.dnd} onCheckedChange={(v) => setSetting("dnd", v)} />
          </Row>
          <Row label={t("Tester une notification", "Send a test notification")}>
            <Btn
              onClick={() =>
                sys.notify({
                  title: t("Notification de test", "Test notification"),
                  body: t("Tout fonctionne.", "Everything works."),
                  app: "settings",
                })
              }
            >
              {t("Envoyer", "Send")}
            </Btn>
          </Row>
          <Row
            label={t("Notifications du navigateur", "Browser notifications")}
            hint={`${t("Etat", "Status")}: ${notif}`}
          >
            <Btn
              onClick={() =>
                void Notification.requestPermission().then(
                  (p) =>
                    p === "granted" &&
                    new Notification("ObedOS", {
                      body: t(
                        "Les notifications systeme sont actives.",
                        "System notifications are on.",
                      ),
                    }),
                )
              }
            >
              {t("Autoriser", "Allow")}
            </Btn>
          </Row>
          <Row label={t("Historique", "History")}>
            <Btn onClick={() => notificationsStore.set([])}>{t("Effacer", "Clear")}</Btn>
          </Row>
        </>
      );
    case "language":
      return (
        <>
          <Row label={t("Langue", "Language")}>
            <Seg
              value={lang}
              onChange={(v) => v !== lang && toggleLang()}
              options={[
                ["fr", "Francais"],
                ["en", "English"],
              ]}
            />
          </Row>
          <Row label={t("Horloge 24 heures", "24-hour clock")}>
            <Switch checked={s.clock24} onCheckedChange={(v) => setSetting("clock24", v)} />
          </Row>
          <Row label={t("Afficher les secondes", "Show seconds")}>
            <Switch checked={s.seconds} onCheckedChange={(v) => setSetting("seconds", v)} />
          </Row>
          <Row label={t("Fuseau horaire", "Time zone")}>
            <select
              value={s.timezone}
              onChange={(e) => setSetting("timezone", e.target.value)}
              aria-label="Time zone"
              className="max-w-52 rounded-lg border border-input bg-background px-2 py-1.5 text-xs"
            >
              {timezones.map((z) => (
                <option key={z} value={z}>
                  {z}
                </option>
              ))}
            </select>
          </Row>
          <Card>
            <p className="text-2xl font-bold tabular-nums">{now ? f.time(now) : "--"}</p>
            <p className="text-sm capitalize text-muted-foreground">
              {now ? f.date(now, true) : ""}
            </p>
          </Card>
        </>
      );
    case "accessibility":
      return (
        <>
          <div className="border-b border-border py-3.5">
            <p className="mb-3 text-sm font-semibold">
              {t("Taille du texte", "Text size")} - {Math.round(s.fontScale * 100)}%
            </p>
            <Slider
              min={85}
              max={140}
              step={5}
              value={[s.fontScale * 100]}
              onValueChange={([v]) => setSetting("fontScale", (v ?? 100) / 100)}
              aria-label="Text size"
            />
          </div>
          <Row label={t("Contraste eleve", "High contrast")}>
            <Switch
              checked={s.highContrast}
              onCheckedChange={(v) => setSetting("highContrast", v)}
            />
          </Row>
          <Row label={t("Reduire les animations", "Reduce motion")}>
            <Switch
              checked={s.motion === "reduced"}
              onCheckedChange={(v) => setSetting("motion", v ? "reduced" : "full")}
            />
          </Row>
          <Row label={t("Reduire la transparence", "Reduce transparency")}>
            <Switch
              checked={!s.transparency}
              onCheckedChange={(v) => setSetting("transparency", !v)}
            />
          </Row>
        </>
      );
    case "users":
      return (
        <>
          <Card>
            <div className="flex items-center gap-4">
              <span
                style={{ background: ACCENTS[s.userColor].value }}
                className="flex h-16 w-16 items-center justify-center rounded-full text-xl font-bold text-white"
              >
                {s.userName.slice(0, 2).toUpperCase()}
              </span>
              <div>
                <p className="text-lg font-bold">{s.userName}</p>
                <p className="text-xs text-muted-foreground">
                  {t(
                    "Compte local, stocke sur cet appareil",
                    "Local account stored on this device",
                  )}
                </p>
              </div>
            </div>
          </Card>
          <Row label={t("Nom", "Name")}>
            <Btn
              onClick={async () => {
                const n = await ask(t("Ton nom", "Your name"), s.userName);
                if (n) setSetting("userName", n.slice(0, 24));
              }}
            >
              {t("Modifier", "Edit")}
            </Btn>
          </Row>
          <div className="border-b border-border py-3.5">
            <p className="text-sm font-semibold">{t("Couleur de l'avatar", "Avatar colour")}</p>
            <div className="mt-3 flex gap-3">
              {(Object.keys(ACCENTS) as AccentId[]).map((k) => (
                <button
                  key={k}
                  type="button"
                  aria-label={k}
                  aria-pressed={s.userColor === k}
                  onClick={() => setSetting("userColor", k)}
                  style={{ background: ACCENTS[k].value }}
                  className={`h-7 w-7 rounded-full ring-offset-2 ring-offset-background ${s.userColor === k ? "ring-2 ring-foreground" : ""}`}
                />
              ))}
            </div>
          </div>
          <Row label={t("Verrouiller la session", "Lock session")}>
            <Btn onClick={sys.lock}>{t("Verrouiller", "Lock")}</Btn>
          </Row>
        </>
      );
    case "battery":
      return battery ? (
        <Card>
          <p className="text-4xl font-bold tabular-nums">{battery.level}%</p>
          <p className="mb-4 text-sm text-muted-foreground">
            {battery.charging ? t("En charge", "Charging") : t("Sur batterie", "On battery")}
          </p>
          <Meter
            value={battery.level}
            label={t("Niveau de charge de cet appareil", "This device's charge level")}
          />
          <div className="mt-5">
            <Btn
              onClick={() => {
                setSetting("motion", "reduced");
                setSetting("transparency", false);
                setSetting("brightness", 70);
              }}
            >
              {t("Activer l'economie d'energie", "Enable low power mode")}
            </Btn>
          </div>
        </Card>
      ) : (
        <Card>
          <p className="text-sm text-muted-foreground">
            {t(
              "Ce navigateur ne communique pas l'etat de la batterie (ordinateur fixe ou Safari/Firefox).",
              "This browser does not report the battery (desktop computer, Safari or Firefox).",
            )}
          </p>
        </Card>
      );
    case "storage":
      return (
        <>
          <Card>
            <p className="text-sm font-semibold">{t("Disque ObedOS", "ObedOS disk")}</p>
            <p className="mb-3 text-2xl font-bold">{formatSize(vfs.usage())}</p>
            <Meter
              value={quota && quota.quota ? (quota.usage / quota.quota) * 100 : 1}
              label={
                quota
                  ? `${formatSize(quota.usage)} ${t("utilises sur", "used of")} ${formatSize(quota.quota)} ${t("disponibles dans le navigateur", "available in the browser")}`
                  : "..."
              }
            />
            <ul className="mt-4 grid grid-cols-2 gap-2 text-sm">
              {Object.entries(counts).map(([k, n]) => (
                <li key={k} className="flex justify-between rounded-lg bg-secondary px-3 py-1.5">
                  <span className="capitalize">{k}</span>
                  <span className="font-semibold tabular-nums">{n}</span>
                </li>
              ))}
            </ul>
          </Card>
          <Row
            label={t("Reinitialiser les fichiers", "Reset files")}
            hint={t("Restaure le disque d'origine", "Restores the original disk")}
          >
            <Btn
              danger
              onClick={async () => {
                if (
                  await confirm(
                    t("Reinitialiser tous les fichiers ?", "Reset all files?"),
                    t("Tes documents seront supprimes.", "Your documents will be deleted."),
                  )
                )
                  void vfs.reset();
              }}
            >
              {t("Reinitialiser", "Reset")}
            </Btn>
          </Row>
          <Row label={t("Reinitialiser les reglages", "Reset settings")}>
            <Btn onClick={() => settingsStore.set(defaultSettings)}>
              {t("Reinitialiser", "Reset")}
            </Btn>
          </Row>
        </>
      );
    case "keyboard":
      return (
        <ul>
          {[
            ["Ctrl / Cmd + K", t("Recherche Spotlight", "Spotlight search")],
            ["F3", "Mission Control"],
            ["F4", "Launchpad"],
            ["Ctrl + Alt + L", t("Verrouiller l'ecran", "Lock screen")],
            ["Alt + W", t("Fermer la fenetre", "Close window")],
            ["Alt + M", t("Reduire la fenetre", "Minimize window")],
            ["Alt + Entree", t("Agrandir / restaurer", "Maximize / restore")],
            ["Alt + ← / →", t("Moitie gauche / droite", "Tile left / right")],
            ["Ctrl + S", t("Enregistrer (editeurs)", "Save (editors)")],
            ["F2 / Suppr", t("Renommer / supprimer (Fichiers)", "Rename / delete (Files)")],
          ].map(([k, l]) => (
            <li key={k} className="flex items-center justify-between border-b border-border py-3">
              <span className="text-sm">{l}</span>
              <kbd className="label-mono rounded-md border border-border bg-card px-2 py-1">
                {k}
              </kbd>
            </li>
          ))}
        </ul>
      );
    case "privacy":
      return (
        <>
          {[
            ["camera", t("Camera", "Camera"), cam],
            ["microphone", t("Microphone", "Microphone"), mic],
            ["geolocation", t("Localisation", "Location"), geo],
            ["notifications", "Notifications", notif],
          ].map(([k, label, state]) => (
            <Row
              key={k}
              label={String(label)}
              hint={t("Autorisation du navigateur", "Browser permission")}
            >
              <span
                className={`rounded-full px-3 py-1 text-xs font-semibold ${state === "granted" ? "bg-primary/20 text-primary" : state === "denied" ? "bg-destructive/20 text-destructive" : "bg-secondary text-muted-foreground"}`}
              >
                {String(state)}
              </span>
            </Row>
          ))}
          <Card>
            <p className="text-sm text-muted-foreground">
              {t(
                "Tout ce que tu fais dans ObedOS reste sur cet appareil. Rien n'est envoye a un serveur, sauf le formulaire de contact.",
                "Everything you do in ObedOS stays on this device. Nothing is sent to a server except the contact form.",
              )}
            </p>
          </Card>
        </>
      );
    case "update":
      return (
        <Card>
          <p className="text-lg font-bold">ObedOS 1.0</p>
          <p className="mb-4 text-sm text-muted-foreground">
            {checked
              ? t("Ton systeme est a jour.", "Your system is up to date.")
              : t("Derniere verification: jamais", "Last check: never")}
          </p>
          <Btn
            onClick={() => {
              setChecking(true);
              window.setTimeout(() => {
                setChecking(false);
                setChecked(true);
              }, 1400);
            }}
          >
            {checking
              ? t("Verification...", "Checking...")
              : t("Rechercher des mises a jour", "Check for updates")}
          </Btn>
          <ul className="mt-5 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
            <li>
              {t("Systeme de fichiers virtuel et corbeille", "Virtual file system and trash")}
            </li>
            <li>{t("Plus de 30 applications", "More than 30 apps")}</li>
            <li>
              {t("Mission Control, Launchpad, Spotlight", "Mission Control, Launchpad, Spotlight")}
            </li>
          </ul>
        </Card>
      );
    case "about":
    default:
      return (
        <>
          <Card>
            <div className="flex items-center gap-4">
              <span className="flex h-16 w-16 items-center justify-center rounded-full border-[7px] border-primary">
                <span className="h-3 w-3 rounded-full bg-primary" />
              </span>
              <div>
                <p className="font-display text-2xl font-black uppercase">ObedOS</p>
                <p className="text-sm text-muted-foreground">
                  {t("Un bureau complet dans ton navigateur", "A complete desktop in your browser")}
                </p>
              </div>
            </div>
          </Card>
          <dl className="mt-3">
            {info.map(([k, v]) => (
              <div
                key={k}
                className="flex justify-between gap-4 border-b border-border py-2.5 text-sm"
              >
                <dt className="text-muted-foreground">{k}</dt>
                <dd className="text-right font-semibold">{v}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-4">
            <Btn
              onClick={() => {
                void navigator.clipboard.writeText(info.map(([k, v]) => `${k}: ${v}`).join("\n"));
                setCopied(true);
                window.setTimeout(() => setCopied(false), 1500);
              }}
            >
              <span className="flex items-center gap-1.5">
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {t("Copier les informations", "Copy info")}
              </span>
            </Btn>
          </div>
        </>
      );
  }
}

export function SettingsApp() {
  const t = useT();
  const s = useSettings();
  const win = useWin();
  const [panel, setPanel] = useState(win.props.panel ?? "display");
  const [query, setQuery] = useState("");
  useEffect(() => {
    if (win.props.panel) setPanel(win.props.panel);
  }, [win.props.panel]);
  const list = SETTINGS_PANELS.filter((p) =>
    `${p.name[0]} ${p.name[1]}`.toLowerCase().includes(query.toLowerCase()),
  );
  const current = SETTINGS_PANELS.find((p) => p.id === panel) ?? SETTINGS_PANELS[0]!;

  return (
    <div className="flex h-full">
      <aside className="flex w-52 shrink-0 flex-col gap-1 overflow-auto border-r border-border bg-card/50 p-2 @2xl:w-60">
        <label className="mb-1 flex items-center gap-2 rounded-lg border border-input bg-background px-2.5 py-1.5">
          <Search className="h-3.5 w-3.5 text-muted-foreground" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("Rechercher", "Search")}
            aria-label={t("Rechercher", "Search")}
            className="w-full bg-transparent text-sm outline-hidden"
          />
        </label>
        <button
          type="button"
          onClick={() => setPanel("users")}
          className="mb-1 flex items-center gap-3 rounded-xl p-2 text-left hover:bg-foreground/5"
        >
          <span
            style={{ background: ACCENTS[s.userColor].value }}
            className="flex h-10 w-10 items-center justify-center rounded-full text-sm font-bold text-white"
          >
            {s.userName.slice(0, 2).toUpperCase()}
          </span>
          <span className="min-w-0">
            <span className="block truncate text-sm font-semibold">{s.userName}</span>
            <span className="block text-xs text-muted-foreground">ObedOS 1.0</span>
          </span>
        </button>
        {list.map((p) => {
          const Icon = p.icon;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => setPanel(p.id)}
              aria-current={panel === p.id}
              className={`flex items-center gap-2.5 rounded-lg px-2 py-1.5 text-left text-sm transition-colors ${panel === p.id ? "bg-primary text-primary-foreground" : "hover:bg-foreground/10"}`}
            >
              <span
                style={{ background: p.color }}
                className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-white"
              >
                <Icon className="h-3.5 w-3.5" />
              </span>
              <span className="truncate">{t(p.name[0], p.name[1])}</span>
            </button>
          );
        })}
      </aside>
      <motion.main
        key={panel}
        initial={{ opacity: 0, x: 14 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.2 }}
        className="min-w-0 flex-1 overflow-auto p-5 @2xl:p-8"
      >
        <h2 className="mb-4 font-display text-xl font-black uppercase">
          {t(current.name[0], current.name[1])}
        </h2>
        <Panel id={panel} />
      </motion.main>
    </div>
  );
}
