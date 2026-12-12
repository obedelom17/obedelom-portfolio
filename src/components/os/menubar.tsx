import { Download, Search, Volume2, VolumeX } from "lucide-react";
import { useEffect, useState } from "react";
import { useApp } from "@/lib/app-context";
import { CV_URL } from "@/lib/content";
import { MENUBAR_H, useOs } from "@/lib/os";
import { usePortfolio } from "@/hooks/use-portfolio";

function Clock() {
  const { lang } = useApp();
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const id = window.setInterval(() => setNow(new Date()), 15_000);
    return () => window.clearInterval(id);
  }, []);
  if (!now) return <span className="tabular-nums">--:--</span>;
  const locale = lang === "fr" ? "fr-FR" : "en-GB";
  const day = new Intl.DateTimeFormat(locale, {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "Africa/Lome",
  }).format(now);
  const time = new Intl.DateTimeFormat(locale, {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Africa/Lome",
  }).format(now);
  return (
    <span className="tabular-nums">
      <span className="hidden sm:inline">{day} </span>
      {time}
    </span>
  );
}

const btn =
  "flex h-7 items-center justify-center gap-1.5 rounded-md px-2 text-sm transition-colors hover:bg-foreground/10";

export function MenuBar({ onSearch }: { onSearch: () => void }) {
  const { t, lang, toggleLang, sound, toggleSound } = useApp();
  const os = useOs();
  const { projects } = usePortfolio();
  const active = os.wins.find((w) => w.id === os.activeId);
  const project =
    active?.app === "project" ? projects.find((p) => p.id === active.props.projectId) : undefined;
  const name = active ? (project?.title ?? t.os.apps[active.app] ?? t.os.brand) : t.os.desktop;
  return (
    <header
      style={{ height: MENUBAR_H }}
      className="glass fixed inset-x-0 top-0 z-40 flex items-center justify-between gap-3 rounded-none border-x-0 border-t-0 px-2 sm:px-3"
    >
      <div className="flex min-w-0 items-center gap-1.5">
        <button
          type="button"
          onClick={() => os.open("about")}
          aria-label={t.os.apps["about"]}
          className={`${btn} px-1.5`}
        >
          <span className="relative flex h-5 w-5 items-center justify-center rounded-full border-[3px] border-primary">
            <span className="h-1 w-1 rounded-full bg-primary" />
          </span>
        </button>
        <span className="font-display text-xs font-extrabold uppercase tracking-wide">
          {t.os.brand}
        </span>
        <span className="mx-1 hidden h-4 w-px bg-border sm:block" />
        <span className="hidden max-w-[40vw] truncate text-sm font-semibold sm:block">{name}</span>
      </div>
      <div className="flex items-center gap-0.5">
        <button type="button" onClick={onSearch} aria-label={t.nav.search} className={btn}>
          <Search className="h-4 w-4" />
          <kbd className="label-mono hidden text-muted-foreground md:inline">⌘K</kbd>
        </button>
        <button
          type="button"
          onClick={toggleSound}
          aria-label={t.nav.sound}
          aria-pressed={sound}
          className={`${btn} ${sound ? "text-primary" : ""}`}
        >
          {sound ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
        </button>
        <button
          type="button"
          onClick={toggleLang}
          aria-label={t.nav.language}
          className={`${btn} label-mono font-semibold`}
        >
          {lang === "fr" ? "EN" : "FR"}
        </button>
        <a
          href={CV_URL}
          target="_blank"
          rel="noreferrer"
          aria-label={t.nav.cv}
          className={`${btn} hidden sm:flex`}
        >
          <Download className="h-4 w-4" />
        </a>
        <span className="ml-1 px-2 text-sm font-medium">
          <Clock />
        </span>
      </div>
    </header>
  );
}
