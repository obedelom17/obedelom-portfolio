import { Cpu, HardDrive, MemoryStick, Timer, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { appFor } from "@/lib/apps-meta";
import { useT } from "@/lib/i18n-os";
import { useOs } from "@/lib/os";
import { formatSize, vfs } from "@/lib/vfs";
import { AppIcon } from "../app-icon";

function Spark({
  values,
  max,
  color = "var(--primary)",
}: {
  values: number[];
  max: number;
  color?: string;
}) {
  const pts = values
    .map(
      (v, i) =>
        `${(i / Math.max(1, values.length - 1)) * 100},${100 - Math.min(100, (v / max) * 100)}`,
    )
    .join(" ");
  return (
    <svg
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      className="h-20 w-full rounded-lg bg-secondary"
    >
      <polyline points={`0,100 ${pts} 100,100`} fill={color} fillOpacity="0.2" stroke="none" />
      <polyline
        points={pts}
        fill="none"
        stroke={color}
        strokeWidth="2"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

export function TaskManagerApp() {
  const t = useT();
  const os = useOs();
  const [tab, setTab] = useState<"proc" | "perf">("proc");
  const [fps, setFps] = useState<number[]>([]);
  const [heap, setHeap] = useState<number[]>([]);
  const [, tick] = useState(0);
  const [quota, setQuota] = useState<{ usage: number; quota: number } | null>(null);
  const frames = useRef(0);

  useEffect(() => {
    let raf = 0;
    const count = () => {
      frames.current++;
      raf = requestAnimationFrame(count);
    };
    raf = requestAnimationFrame(count);
    const id = window.setInterval(() => {
      setFps((v) => [...v.slice(-59), frames.current]);
      frames.current = 0;
      const mem = (performance as Performance & { memory?: { usedJSHeapSize: number } }).memory;
      if (mem) setHeap((v) => [...v.slice(-59), mem.usedJSHeapSize / 1024 / 1024]);
      tick((n) => n + 1);
    }, 1000);
    void navigator.storage
      ?.estimate?.()
      .then((e) => setQuota({ usage: e.usage ?? 0, quota: e.quota ?? 0 }));
    return () => {
      cancelAnimationFrame(raf);
      window.clearInterval(id);
    };
  }, []);

  const nav = navigator as Navigator & { deviceMemory?: number };
  const lastFps = fps[fps.length - 1] ?? 0;
  const lastHeap = heap[heap.length - 1];
  const age = (at: number) => {
    const s = Math.floor((Date.now() - at) / 1000);
    return s < 60 ? `${s}s` : `${Math.floor(s / 60)}m ${s % 60}s`;
  };

  return (
    <div className="flex h-full flex-col">
      <div className="flex gap-1 border-b border-border bg-card/60 p-2">
        {(
          [
            ["proc", t("Processus", "Processes")],
            ["perf", t("Performances", "Performance")],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            aria-pressed={tab === id}
            className={`rounded-lg px-4 py-1.5 text-sm font-semibold ${tab === id ? "bg-primary text-primary-foreground" : "hover:bg-foreground/10"}`}
          >
            {label}
          </button>
        ))}
        {tab === "proc" && os.wins.length > 0 && (
          <button
            type="button"
            onClick={os.closeAll}
            className="ml-auto rounded-lg bg-destructive px-3 py-1.5 text-xs font-semibold text-destructive-foreground"
          >
            {t("Tout quitter", "Quit all")}
          </button>
        )}
      </div>
      {tab === "proc" ? (
        <div className="min-h-0 flex-1 overflow-auto p-3">
          {os.wins.length === 0 ? (
            <p className="mt-16 text-center text-sm text-muted-foreground">
              {t("Aucun processus utilisateur", "No user processes")}
            </p>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="label-mono text-left text-muted-foreground">
                  <th className="px-2 py-1 font-normal">{t("Nom", "Name")}</th>
                  <th className="hidden px-2 py-1 font-normal @lg:table-cell">ID</th>
                  <th className="px-2 py-1 font-normal">{t("Etat", "State")}</th>
                  <th className="px-2 py-1 font-normal">{t("Duree", "Uptime")}</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {os.wins.map((w) => (
                  <tr key={w.id} className="border-t border-border">
                    <td className="px-2 py-2">
                      <span className="flex items-center gap-2">
                        <AppIcon id={w.app} size={24} />
                        <span className="font-medium">
                          {w.title ?? t(appFor(w.app).name[0], appFor(w.app).name[1])}
                        </span>
                      </span>
                    </td>
                    <td className="hidden px-2 font-mono text-xs text-muted-foreground @lg:table-cell">
                      {w.id}
                    </td>
                    <td className="px-2">
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-semibold ${w.minimized ? "bg-secondary text-muted-foreground" : "bg-primary/20 text-primary"}`}
                      >
                        {w.minimized
                          ? t("Reduite", "Minimized")
                          : os.activeId === w.id
                            ? t("Au premier plan", "Foreground")
                            : t("En cours", "Running")}
                      </span>
                    </td>
                    <td className="px-2 tabular-nums text-muted-foreground">{age(w.openedAt)}</td>
                    <td className="px-2 text-right">
                      <button
                        type="button"
                        onClick={() => os.close(w.id)}
                        aria-label={t("Quitter", "Quit")}
                        className="rounded-md p-1.5 hover:bg-destructive/20 hover:text-destructive"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      ) : (
        <div className="grid min-h-0 flex-1 content-start gap-4 overflow-auto p-4 @xl:grid-cols-2">
          <div className="rounded-2xl border border-border bg-card p-4">
            <p className="flex items-center gap-2 text-sm font-semibold">
              <Timer className="h-4 w-4 text-primary" />
              {t("Images par seconde", "Frames per second")}
            </p>
            <p className="my-2 text-3xl font-bold tabular-nums">{lastFps}</p>
            <Spark values={fps} max={75} />
          </div>
          <div className="rounded-2xl border border-border bg-card p-4">
            <p className="flex items-center gap-2 text-sm font-semibold">
              <MemoryStick className="h-4 w-4 text-primary" />
              {t("Memoire JavaScript", "JavaScript memory")}
            </p>
            <p className="my-2 text-3xl font-bold tabular-nums">
              {lastHeap ? `${lastHeap.toFixed(1)} MB` : "n/a"}
            </p>
            {heap.length > 1 ? (
              <Spark values={heap} max={Math.max(64, ...heap)} color="oklch(0.65 0.18 300)" />
            ) : (
              <p className="text-xs text-muted-foreground">
                {t("Non communiquee par ce navigateur", "Not reported by this browser")}
              </p>
            )}
          </div>
          <div className="rounded-2xl border border-border bg-card p-4">
            <p className="flex items-center gap-2 text-sm font-semibold">
              <Cpu className="h-4 w-4 text-primary" />
              {t("Processeur", "Processor")}
            </p>
            <p className="my-2 text-3xl font-bold">
              {nav.hardwareConcurrency ?? "?"}{" "}
              <span className="text-base font-medium text-muted-foreground">
                {t("coeurs logiques", "logical cores")}
              </span>
            </p>
            <p className="text-xs text-muted-foreground">
              {t("Memoire de l'appareil", "Device memory")}:{" "}
              {nav.deviceMemory ? `${nav.deviceMemory} GB` : "n/a"}
            </p>
          </div>
          <div className="rounded-2xl border border-border bg-card p-4">
            <p className="flex items-center gap-2 text-sm font-semibold">
              <HardDrive className="h-4 w-4 text-primary" />
              {t("Stockage", "Storage")}
            </p>
            <p className="my-2 text-3xl font-bold tabular-nums">{formatSize(vfs.usage())}</p>
            <p className="text-xs text-muted-foreground">
              {quota ? `${formatSize(quota.usage)} / ${formatSize(quota.quota)}` : ""}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
