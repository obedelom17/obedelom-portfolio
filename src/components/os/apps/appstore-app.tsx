import { motion } from "motion/react";
import { Check, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { APP_LIST, CATEGORY_LABELS, type AppCategory } from "@/lib/apps-meta";
import { useT } from "@/lib/i18n-os";
import { useOs } from "@/lib/os";
import { setSetting, useSettings } from "@/lib/settings";
import { useSystem } from "@/lib/system";
import { AppIcon } from "../app-icon";

export function AppStoreApp() {
  const t = useT();
  const os = useOs();
  const sys = useSystem();
  const s = useSettings();
  const [cat, setCat] = useState<AppCategory | "all">("all");
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState<string | null>(null);

  const apps = useMemo(
    () =>
      APP_LIST.filter(
        (a) =>
          !a.hidden &&
          (cat === "all" || a.category === cat) &&
          `${a.name[0]} ${a.name[1]} ${a.desc[0]} ${a.desc[1]}`
            .toLowerCase()
            .includes(query.toLowerCase()),
      ),
    [cat, query],
  );
  const installed = (id: string) => !s.removedApps.includes(id);

  const install = (id: string, name: string) => {
    setBusy(id);
    window.setTimeout(() => {
      setBusy(null);
      setSetting(
        "removedApps",
        s.removedApps.filter((x) => x !== id),
      );
      if (!s.pinned.includes(id)) setSetting("pinned", [...s.pinned, id]);
      sys.notify({ title: t(`${name} est installee`, `${name} installed`), app: id });
    }, 1100);
  };
  const remove = (id: string) => {
    os.closeApp(id);
    setSetting("removedApps", [...s.removedApps, id]);
    setSetting(
      "pinned",
      s.pinned.filter((x) => x !== id),
    );
  };

  return (
    <div className="flex h-full flex-col">
      <div className="flex flex-wrap items-center gap-2 border-b border-border bg-card/60 p-3">
        <div className="flex flex-1 flex-wrap gap-1.5">
          {(["all", ...Object.keys(CATEGORY_LABELS)] as (AppCategory | "all")[]).map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCat(c)}
              aria-pressed={cat === c}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${cat === c ? "bg-primary text-primary-foreground" : "bg-secondary hover:bg-foreground/15"}`}
            >
              {c === "all" ? t("Tout", "All") : t(CATEGORY_LABELS[c][0], CATEGORY_LABELS[c][1])}
            </button>
          ))}
        </div>
        <label className="flex items-center gap-2 rounded-full border border-input bg-background px-3 py-1.5">
          <Search className="h-3.5 w-3.5 text-muted-foreground" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("Rechercher", "Search")}
            aria-label={t("Rechercher", "Search")}
            className="w-32 bg-transparent text-sm outline-hidden"
          />
        </label>
      </div>
      <div className="min-h-0 flex-1 overflow-auto p-4">
        {cat === "all" && !query && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-5 overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-500 via-teal-600 to-sky-700 p-6 text-white"
          >
            <p className="label-mono text-white/80">{t("A la une", "Featured")}</p>
            <p className="mt-2 font-display text-2xl font-black uppercase">
              {t("Tout est deja installe", "Everything is already installed")}
            </p>
            <p className="mt-1 max-w-md text-sm text-white/85">
              {t(
                "Retire ce dont tu n'as pas besoin: l'application disparait du Dock, du Launchpad et de la recherche, et tu peux la reinstaller ici.",
                "Remove what you don't need: the app disappears from the Dock, Launchpad and search, and you can reinstall it here.",
              )}
            </p>
          </motion.div>
        )}
        <ul className="grid gap-3 @xl:grid-cols-2">
          {apps.map((a, i) => (
            <motion.li
              key={a.id}
              layout
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: Math.min(i * 0.02, 0.3) }}
              className="flex items-center gap-3 rounded-2xl border border-border bg-card p-3"
            >
              <AppIcon id={a.id} size={52} />
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{t(a.name[0], a.name[1])}</p>
                <p className="truncate text-xs text-muted-foreground">{t(a.desc[0], a.desc[1])}</p>
                <p className="label-mono mt-0.5 text-muted-foreground">
                  {t(CATEGORY_LABELS[a.category][0], CATEGORY_LABELS[a.category][1])}
                </p>
              </div>
              {installed(a.id) ? (
                <div className="flex flex-col items-end gap-1">
                  <button
                    type="button"
                    onClick={() => os.open(a.id)}
                    className="rounded-full bg-primary px-4 py-1.5 text-xs font-bold text-primary-foreground"
                  >
                    {t("Ouvrir", "Open")}
                  </button>
                  {!a.system && (
                    <button
                      type="button"
                      onClick={() => remove(a.id)}
                      className="text-[11px] text-muted-foreground hover:text-destructive"
                    >
                      {t("Retirer", "Remove")}
                    </button>
                  )}
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => install(a.id, t(a.name[0], a.name[1]))}
                  disabled={busy === a.id}
                  className="relative min-w-20 overflow-hidden rounded-full bg-secondary px-4 py-1.5 text-xs font-bold hover:bg-foreground/15"
                >
                  {busy === a.id ? (
                    <>
                      <motion.span
                        className="absolute inset-0 origin-left bg-primary/40"
                        initial={{ scaleX: 0 }}
                        animate={{ scaleX: 1 }}
                        transition={{ duration: 1 }}
                      />
                      <span className="relative">...</span>
                    </>
                  ) : (
                    <span className="flex items-center justify-center gap-1">
                      {t("Obtenir", "Get")}
                    </span>
                  )}
                </button>
              )}
              {installed(a.id) && <Check className="hidden" />}
            </motion.li>
          ))}
        </ul>
      </div>
    </div>
  );
}
