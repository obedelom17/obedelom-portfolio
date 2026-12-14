import { motion } from "motion/react";
import {
  Calculator,
  CornerDownLeft,
  FileText,
  Globe,
  Search,
  Settings as SettingsIcon,
  Zap,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { APP_LIST } from "@/lib/apps-meta";
import { tryCalculate } from "@/lib/calc";
import { useT } from "@/lib/i18n-os";
import { useOs } from "@/lib/os";
import { setSetting, useSettings } from "@/lib/settings";
import { SETTINGS_PANELS } from "@/lib/settings-panels";
import { useSystem } from "@/lib/system";
import { kindOf, pathOf, vfsStore } from "@/lib/vfs";
import { usePortfolio } from "@/hooks/use-portfolio";
import { AppIcon } from "./app-icon";

type Result = {
  id: string;
  group: string;
  title: string;
  hint?: string;
  icon: React.ReactNode;
  run: () => void;
};

const score = (text: string, q: string) => {
  const s = text.toLowerCase();
  return s.startsWith(q)
    ? 3
    : s.split(/\s+/).some((w) => w.startsWith(q))
      ? 2
      : s.includes(q)
        ? 1
        : 0;
};

export function Spotlight() {
  const t = useT();
  const os = useOs();
  const sys = useSystem();
  const s = useSettings();
  const tree = vfsStore.use();
  const { projects } = usePortfolio();
  const [query, setQuery] = useState("");
  const [index, setIndex] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => input.current?.focus(), []);

  const results = useMemo<Result[]>(() => {
    const q = query.trim().toLowerCase();
    const go = (fn: () => void) => () => {
      sys.closeOverlay();
      fn();
    };
    const out: Result[] = [];
    const calc = q ? tryCalculate(query) : null;
    if (calc !== null)
      out.push({
        id: "calc",
        group: t("Calcul", "Calculation"),
        title: `= ${calc}`,
        hint: query,
        icon: <Calculator className="h-5 w-5" />,
        run: go(() => void navigator.clipboard?.writeText(calc)),
      });

    const commands: { title: string; run: () => void }[] = [
      { title: t("Verrouiller l'ecran", "Lock screen"), run: sys.lock },
      { title: t("Mettre en veille", "Sleep"), run: sys.sleep },
      { title: t("Redemarrer", "Restart"), run: sys.restart },
      {
        title: t("Basculer en mode sombre / clair", "Toggle dark / light mode"),
        run: () => setSetting("theme", s.theme === "dark" ? "light" : "dark"),
      },
      { title: t("Afficher le bureau", "Show desktop"), run: os.minimizeAll },
      { title: t("Fermer toutes les fenetres", "Close all windows"), run: os.closeAll },
      { title: "Mission Control", run: () => sys.setOverlay("mission") },
      { title: t("Ouvrir le Launchpad", "Open Launchpad"), run: () => sys.setOverlay("launchpad") },
    ];

    if (!q) {
      APP_LIST.filter((a) => !a.hidden && !s.removedApps.includes(a.id))
        .slice(0, 8)
        .forEach((a) =>
          out.push({
            id: `app-${a.id}`,
            group: t("Applications", "Applications"),
            title: t(a.name[0], a.name[1]),
            hint: t(a.desc[0], a.desc[1]),
            icon: <AppIcon id={a.id} size={28} />,
            run: go(() => void os.open(a.id)),
          }),
        );
      return out;
    }

    APP_LIST.filter((a) => !a.hidden && !s.removedApps.includes(a.id))
      .map((a) => ({ a, sc: Math.max(score(a.name[0], q), score(a.name[1], q)) }))
      .filter((x) => x.sc > 0)
      .sort((x, y) => y.sc - x.sc)
      .forEach(({ a }) =>
        out.push({
          id: `app-${a.id}`,
          group: t("Applications", "Applications"),
          title: t(a.name[0], a.name[1]),
          hint: t(a.desc[0], a.desc[1]),
          icon: <AppIcon id={a.id} size={28} />,
          run: go(() => void os.open(a.id)),
        }),
      );

    projects
      .filter((p) => score(`${p.title} ${p.stack.join(" ")}`, q) > 0)
      .slice(0, 4)
      .forEach((p) =>
        out.push({
          id: `proj-${p.id}`,
          group: t("Projets", "Projects"),
          title: p.title,
          hint: p.stack.slice(0, 3).join(" · "),
          icon: <AppIcon id="projects" size={28} />,
          run: go(() => void os.open("project", { projectId: p.id })),
        }),
      );

    Object.values(tree)
      .filter((n) => !n.trashed && n.parent !== null && score(n.name, q) > 0)
      .slice(0, 6)
      .forEach((n) =>
        out.push({
          id: `file-${n.id}`,
          group: t("Fichiers", "Files"),
          title: n.name,
          hint: pathOf(tree, n.id),
          icon: <FileText className="h-5 w-5" data-kind={kindOf(n)} />,
          run: go(() => os.openNode(n)),
        }),
      );

    SETTINGS_PANELS.filter((p) => score(`${p.name[0]} ${p.name[1]}`, q) > 0).forEach((p) =>
      out.push({
        id: `set-${p.id}`,
        group: t("Reglages", "Settings"),
        title: t(p.name[0], p.name[1]),
        icon: <SettingsIcon className="h-5 w-5" />,
        run: go(() => void os.open("settings", { panel: p.id })),
      }),
    );
    commands
      .filter((c) => score(c.title, q) > 0)
      .forEach((c) =>
        out.push({
          id: `cmd-${c.title}`,
          group: t("Actions", "Actions"),
          title: c.title,
          icon: <Zap className="h-5 w-5" />,
          run: go(c.run),
        }),
      );
    out.push({
      id: "web",
      group: t("Web", "Web"),
      title: t(`Rechercher "${query}" sur Wikipedia`, `Search "${query}" on Wikipedia`),
      icon: <Globe className="h-5 w-5" />,
      run: go(() => void os.open("browser", { query }, { fresh: true })),
    });
    return out;
  }, [query, tree, projects, os, sys, s.removedApps, s.theme, t]);

  useEffect(() => setIndex(0), [query]);

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setIndex((i) => Math.min(i + 1, results.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setIndex((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter") results[index]?.run();
  };

  let lastGroup = "";
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={sys.closeOverlay}
      className="fixed inset-0 z-[46] flex items-start justify-center bg-black/30 px-4 pt-[14vh] backdrop-blur-sm"
    >
      <motion.div
        initial={{ scale: 0.94, y: -12 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.96 }}
        transition={{ type: "spring", stiffness: 380, damping: 28 }}
        onClick={(e) => e.stopPropagation()}
        className="glass-strong w-full max-w-xl overflow-hidden rounded-2xl shadow-lift"
      >
        <div className="flex items-center gap-3 border-b border-border px-4 py-3.5">
          <Search className="h-5 w-5 text-muted-foreground" />
          <input
            ref={input}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={onKey}
            placeholder={t(
              "Rechercher des apps, fichiers, calculs, reglages...",
              "Search apps, files, maths, settings...",
            )}
            aria-label={t("Recherche", "Search")}
            className="w-full bg-transparent text-lg outline-hidden placeholder:text-muted-foreground"
          />
        </div>
        <ul className="max-h-[52vh] overflow-auto p-2" role="listbox">
          {results.map((r, i) => {
            const header = r.group !== lastGroup ? r.group : null;
            lastGroup = r.group;
            return (
              <li key={r.id} role="option" aria-selected={i === index}>
                {header && (
                  <p className="label-mono px-3 pb-1 pt-3 text-muted-foreground">{header}</p>
                )}
                <button
                  type="button"
                  onMouseMove={() => setIndex(i)}
                  onClick={r.run}
                  className={`flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left transition-colors ${i === index ? "bg-primary text-primary-foreground" : ""}`}
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center">
                    {r.icon}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">{r.title}</span>
                    {r.hint && (
                      <span
                        className={`block truncate text-xs ${i === index ? "text-primary-foreground/80" : "text-muted-foreground"}`}
                      >
                        {r.hint}
                      </span>
                    )}
                  </span>
                  {i === index && <CornerDownLeft className="h-4 w-4 shrink-0" />}
                </button>
              </li>
            );
          })}
          {results.length === 0 && (
            <li className="p-6 text-center text-sm text-muted-foreground">
              {t("Aucun resultat", "No results")}
            </li>
          )}
        </ul>
      </motion.div>
    </motion.div>
  );
}
