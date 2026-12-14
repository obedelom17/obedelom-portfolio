import { Flag, Pause, Play, Plus, RotateCcw, Trash2, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Switch } from "@/components/ui/switch";
import { beep, ringtone } from "@/lib/beep";
import { useNow, useT } from "@/lib/i18n-os";
import { alarmsStore, citiesStore } from "@/lib/os-data";
import { uid } from "@/lib/store";
import { useSystem } from "@/lib/system";

type Tab = "world" | "alarm" | "stopwatch" | "timer";

function Analog({ date, tz }: { date: Date; tz: string }) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    hour: "numeric",
    minute: "numeric",
    second: "numeric",
    hourCycle: "h23",
    timeZone: tz,
  }).formatToParts(date);
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0);
  const h = get("hour"),
    m = get("minute"),
    s = get("second");
  const hand = (angle: number, len: number, w: number, color: string) => (
    <line
      x1="50"
      y1="50"
      x2={50 + len * Math.sin((angle * Math.PI) / 180)}
      y2={50 - len * Math.cos((angle * Math.PI) / 180)}
      stroke={color}
      strokeWidth={w}
      strokeLinecap="round"
    />
  );
  return (
    <svg viewBox="0 0 100 100" className="h-44 w-44" role="img" aria-label="Analog clock">
      <circle cx="50" cy="50" r="48" fill="var(--card)" stroke="var(--border)" strokeWidth="1.5" />
      {Array.from({ length: 12 }, (_, i) => (
        <line
          key={i}
          x1={50 + 42 * Math.sin((i * Math.PI) / 6)}
          y1={50 - 42 * Math.cos((i * Math.PI) / 6)}
          x2={50 + 46 * Math.sin((i * Math.PI) / 6)}
          y2={50 - 46 * Math.cos((i * Math.PI) / 6)}
          stroke="currentColor"
          strokeWidth={i % 3 === 0 ? 2 : 1}
        />
      ))}
      {hand(((h % 12) + m / 60) * 30, 24, 3.2, "currentColor")}
      {hand((m + s / 60) * 6, 35, 2.2, "currentColor")}
      {hand(s * 6, 40, 1, "var(--primary)")}
      <circle cx="50" cy="50" r="2.6" fill="var(--primary)" />
    </svg>
  );
}

const DAYS = ["D", "L", "M", "M", "J", "V", "S"];

export function ClockApp() {
  const t = useT();
  const sys = useSystem();
  const [tab, setTab] = useState<Tab>("world");
  const now = useNow(1000);
  const cities = citiesStore.use();
  const alarms = alarmsStore.use();
  const zones = useMemo(
    () =>
      (Intl as unknown as { supportedValuesOf?: (k: string) => string[] }).supportedValuesOf?.(
        "timeZone",
      ) ?? ["Africa/Lome", "Europe/Paris", "America/New_York", "Asia/Tokyo", "Australia/Sydney"],
    [],
  );

  // stopwatch
  const [sw, setSw] = useState({ running: false, base: 0, started: 0 });
  const [laps, setLaps] = useState<number[]>([]);
  const [, force] = useState(0);
  useEffect(() => {
    if (!sw.running) return;
    const id = window.setInterval(() => force((n) => n + 1), 47);
    return () => window.clearInterval(id);
  }, [sw.running]);
  const elapsed = sw.base + (sw.running ? Date.now() - sw.started : 0);
  const fmt = (ms: number) =>
    `${String(Math.floor(ms / 60000)).padStart(2, "0")}:${String(Math.floor(ms / 1000) % 60).padStart(2, "0")}.${String(Math.floor(ms / 10) % 100).padStart(2, "0")}`;

  // timer
  const [timer, setTimer] = useState({ total: 300, left: 300, running: false });
  const timerRef = useRef(timer);
  timerRef.current = timer;
  useEffect(() => {
    if (!timer.running) return;
    const id = window.setInterval(() => {
      const cur = timerRef.current;
      if (cur.left <= 1) {
        setTimer({ ...cur, left: 0, running: false });
        sys.notify({ title: t("Minuteur termine", "Timer finished"), app: "clock" });
        ringtone();
      } else setTimer({ ...cur, left: cur.left - 1 });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timer.running, sys, t]);

  const [alarmTime, setAlarmTime] = useState("07:00");
  const [alarmLabel, setAlarmLabel] = useState("");
  const [alarmDays, setAlarmDays] = useState<number[]>([]);
  const [zone, setZone] = useState("");
  const tzTime = (tz: string) =>
    now
      ? new Intl.DateTimeFormat("fr-FR", {
          hour: "2-digit",
          minute: "2-digit",
          timeZone: tz,
        }).format(now)
      : "--:--";
  const tzDay = (tz: string) =>
    now
      ? new Intl.DateTimeFormat(undefined, {
          weekday: "short",
          day: "numeric",
          month: "short",
          timeZone: tz,
        }).format(now)
      : "";

  const circ = 2 * Math.PI * 70;
  const tabs: [Tab, string][] = [
    ["world", t("Monde", "World")],
    ["alarm", t("Alarmes", "Alarms")],
    ["stopwatch", t("Chronometre", "Stopwatch")],
    ["timer", t("Minuteur", "Timer")],
  ];

  return (
    <div className="flex h-full flex-col">
      <div className="flex gap-1 border-b border-border bg-card/60 p-2">
        {tabs.map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            aria-pressed={tab === id}
            className={`flex-1 rounded-lg px-3 py-1.5 text-sm font-semibold ${tab === id ? "bg-primary text-primary-foreground" : "hover:bg-foreground/10"}`}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="min-h-0 flex-1 overflow-auto p-4">
        {tab === "world" && (
          <>
            <div className="flex flex-col items-center gap-1 pb-4">
              {now && <Analog date={now} tz={cities[0] ?? "Africa/Lome"} />}
              <p className="text-lg font-semibold">
                {(cities[0] ?? "Africa/Lome").split("/").pop()?.replace("_", " ")}
              </p>
            </div>
            <ul>
              {cities.map((c) => (
                <li
                  key={c}
                  className="flex items-center justify-between border-t border-border py-3"
                >
                  <div>
                    <p className="font-semibold">{c.split("/").pop()?.replace(/_/g, " ")}</p>
                    <p className="text-xs text-muted-foreground">{tzDay(c)}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-3xl font-light tabular-nums">{tzTime(c)}</span>
                    {cities.length > 1 && (
                      <button
                        type="button"
                        onClick={() => citiesStore.set((l) => l.filter((x) => x !== c))}
                        aria-label="Remove"
                        className="rounded p-1 text-muted-foreground hover:text-destructive"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (zone && zones.includes(zone) && !cities.includes(zone)) {
                  citiesStore.set((l) => [...l, zone]);
                  setZone("");
                }
              }}
              className="mt-4 flex gap-2"
            >
              <input
                list="zones"
                value={zone}
                onChange={(e) => setZone(e.target.value)}
                placeholder="Europe/London"
                aria-label={t("Ajouter une ville", "Add a city")}
                className="min-w-0 flex-1 rounded-lg border border-input bg-background px-3 py-2 text-sm outline-hidden focus:border-primary"
              />
              <datalist id="zones">
                {zones.map((z) => (
                  <option key={z} value={z} />
                ))}
              </datalist>
              <button
                type="submit"
                aria-label="Add"
                className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground"
              >
                <Plus className="h-4 w-4" />
              </button>
            </form>
          </>
        )}
        {tab === "alarm" && (
          <>
            <ul>
              {alarms.length === 0 && (
                <li className="py-6 text-center text-sm text-muted-foreground">
                  {t("Aucune alarme", "No alarms")}
                </li>
              )}
              {alarms.map((a) => (
                <li
                  key={a.id}
                  className="flex items-center justify-between border-b border-border py-3"
                >
                  <div>
                    <p
                      className={`text-4xl font-light tabular-nums ${a.on ? "" : "text-muted-foreground"}`}
                    >
                      {a.time}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {a.label || t("Alarme", "Alarm")}
                      {a.days.length ? ` - ${a.days.map((d) => DAYS[d]).join(" ")}` : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <Switch
                      checked={a.on}
                      onCheckedChange={(v) =>
                        alarmsStore.set((l) => l.map((x) => (x.id === a.id ? { ...x, on: v } : x)))
                      }
                      aria-label="Toggle alarm"
                    />
                    <button
                      type="button"
                      onClick={() => alarmsStore.set((l) => l.filter((x) => x.id !== a.id))}
                      aria-label="Delete"
                      className="rounded p-1 hover:text-destructive"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                alarmsStore.set((l) => [
                  ...l,
                  {
                    id: uid(),
                    time: alarmTime,
                    label: alarmLabel,
                    days: alarmDays,
                    on: true,
                    lastFired: "",
                  },
                ]);
                setAlarmLabel("");
              }}
              className="mt-4 space-y-3 rounded-2xl border border-border bg-card p-3"
            >
              <div className="flex gap-2">
                <input
                  type="time"
                  value={alarmTime}
                  onChange={(e) => setAlarmTime(e.target.value)}
                  aria-label="Time"
                  className="rounded-lg border border-input bg-background px-2 py-1.5 text-lg"
                />
                <input
                  value={alarmLabel}
                  onChange={(e) => setAlarmLabel(e.target.value)}
                  placeholder={t("Nom", "Label")}
                  aria-label="Label"
                  className="min-w-0 flex-1 rounded-lg border border-input bg-background px-3 text-sm outline-hidden focus:border-primary"
                />
              </div>
              <div className="flex justify-between">
                {DAYS.map((d, i) => (
                  <button
                    key={i}
                    type="button"
                    aria-pressed={alarmDays.includes(i)}
                    onClick={() =>
                      setAlarmDays((l) => (l.includes(i) ? l.filter((x) => x !== i) : [...l, i]))
                    }
                    className={`h-8 w-8 rounded-full text-xs font-semibold ${alarmDays.includes(i) ? "bg-primary text-primary-foreground" : "bg-secondary"}`}
                  >
                    {d}
                  </button>
                ))}
              </div>
              <button
                type="submit"
                className="w-full rounded-lg bg-primary py-2 text-sm font-semibold text-primary-foreground"
              >
                {t("Ajouter l'alarme", "Add alarm")}
              </button>
              <p className="text-xs text-muted-foreground">
                {t(
                  "Les alarmes sonnent tant qu'ObedOS est ouvert dans un onglet.",
                  "Alarms ring while ObedOS is open in a tab.",
                )}
              </p>
            </form>
          </>
        )}
        {tab === "stopwatch" && (
          <div className="flex flex-col items-center">
            <p className="my-6 text-6xl font-extralight tabular-nums">{fmt(elapsed)}</p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() =>
                  sw.running
                    ? setLaps((l) => [elapsed, ...l])
                    : (setSw({ running: false, base: 0, started: 0 }), setLaps([]))
                }
                className="flex h-12 items-center gap-2 rounded-full bg-secondary px-5 text-sm font-semibold"
              >
                {sw.running ? (
                  <>
                    <Flag className="h-4 w-4" />
                    {t("Tour", "Lap")}
                  </>
                ) : (
                  <>
                    <RotateCcw className="h-4 w-4" />
                    Reset
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() =>
                  setSw((s) =>
                    s.running
                      ? { running: false, base: s.base + Date.now() - s.started, started: 0 }
                      : { ...s, running: true, started: Date.now() },
                  )
                }
                className={`flex h-12 items-center gap-2 rounded-full px-6 text-sm font-semibold ${sw.running ? "bg-destructive text-destructive-foreground" : "bg-primary text-primary-foreground"}`}
              >
                {sw.running ? (
                  <>
                    <Pause className="h-4 w-4" />
                    Stop
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4" />
                    Start
                  </>
                )}
              </button>
            </div>
            <ul className="mt-6 w-full max-w-xs">
              {laps.map((l, i) => (
                <li
                  key={i}
                  className="flex justify-between border-b border-border py-2 text-sm tabular-nums"
                >
                  <span className="text-muted-foreground">
                    {t("Tour", "Lap")} {laps.length - i}
                  </span>
                  <span>{fmt(l)}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
        {tab === "timer" && (
          <div className="flex flex-col items-center">
            <div className="relative my-4 flex h-52 w-52 items-center justify-center">
              <svg viewBox="0 0 160 160" className="absolute inset-0 -rotate-90">
                <circle
                  cx="80"
                  cy="80"
                  r="70"
                  fill="none"
                  stroke="currentColor"
                  strokeOpacity="0.12"
                  strokeWidth="8"
                />
                <circle
                  cx="80"
                  cy="80"
                  r="70"
                  fill="none"
                  stroke="var(--primary)"
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={circ}
                  strokeDashoffset={circ * (1 - (timer.total ? timer.left / timer.total : 0))}
                  className="transition-[stroke-dashoffset] duration-1000 ease-linear"
                />
              </svg>
              <p className="text-5xl font-extralight tabular-nums">
                {String(Math.floor(timer.left / 60)).padStart(2, "0")}:
                {String(timer.left % 60).padStart(2, "0")}
              </p>
            </div>
            <div className="mb-4 flex gap-2">
              {[1, 5, 10, 25].map((m) => (
                <button
                  key={m}
                  type="button"
                  disabled={timer.running}
                  onClick={() => setTimer({ total: m * 60, left: m * 60, running: false })}
                  className="rounded-full bg-secondary px-4 py-1.5 text-sm font-semibold disabled:opacity-40"
                >
                  {m} min
                </button>
              ))}
            </div>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setTimer((s) => ({ ...s, left: s.total, running: false }))}
                className="flex h-12 items-center gap-2 rounded-full bg-secondary px-5 text-sm font-semibold"
              >
                <RotateCcw className="h-4 w-4" />
                Reset
              </button>
              <button
                type="button"
                onClick={() => {
                  beep(440, 0.05, 0.05);
                  setTimer((s) =>
                    s.left === 0
                      ? { ...s, left: s.total, running: true }
                      : { ...s, running: !s.running },
                  );
                }}
                className="flex h-12 items-center gap-2 rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground"
              >
                {timer.running ? (
                  <>
                    <Pause className="h-4 w-4" />
                    Pause
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4" />
                    Start
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
