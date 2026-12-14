import {
  ArrowLeft,
  ArrowRight,
  ExternalLink,
  Globe,
  Home,
  Plus,
  RotateCw,
  Search,
  Star,
  X,
} from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useApp } from "@/lib/app-context";
import { useT } from "@/lib/i18n-os";
import { useWin } from "@/lib/os";
import { bookmarksStore } from "@/lib/os-data";
import { uid } from "@/lib/store";
import { vfs, vfsStore } from "@/lib/vfs";

type Tab = { id: string; history: string[]; index: number; reload: number };
const HOME = "about:home";
const newTab = (url = HOME): Tab => ({ id: uid(), history: [url], index: 0, reload: 0 });

export function BrowserApp() {
  const t = useT();
  const { lang } = useApp();
  const win = useWin();
  const bookmarks = bookmarksStore.use();
  const [tabs, setTabs] = useState<Tab[]>(() => [newTab(win.props.url ?? HOME)]);
  const [active, setActive] = useState(0);
  const [address, setAddress] = useState("");
  const [notice, setNotice] = useState(true);
  const tab = tabs[active] ?? tabs[0]!;
  const url = tab.history[tab.index] ?? HOME;
  const handled = useRef("");

  const searchUrl = (q: string) =>
    `https://${lang}.wikipedia.org/w/index.php?search=${encodeURIComponent(q)}`;
  const normalize = (raw: string) => {
    const v = raw.trim();
    if (!v) return HOME;
    if (/^about:/.test(v)) return v;
    if (/^https?:\/\//i.test(v)) return v;
    if (/^[\w-]+(\.[\w-]+)+(\/.*)?$/.test(v) && !/\s/.test(v)) return `https://${v}`;
    return searchUrl(v);
  };
  const go = (raw: string) => {
    const next = normalize(raw);
    setTabs((list) =>
      list.map((x, i) =>
        i === active
          ? { ...x, history: [...x.history.slice(0, x.index + 1), next], index: x.index + 1 }
          : x,
      ),
    );
  };

  useEffect(() => setAddress(url === HOME ? "" : url), [url, active]);
  useEffect(
    () =>
      win.setTitle(
        url === HOME ? t("Nouvel onglet", "New Tab") : url.replace(/^https?:\/\//, "").slice(0, 40),
      ),
    [url],
  ); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const sig = `${win.props.query ?? ""}|${win.props.nodeId ?? ""}|${win.props.url ?? ""}`;
    if (sig === "||" || handled.current === sig) return;
    handled.current = sig;
    if (win.props.query) return go(win.props.query);
    if (win.props.url) return go(win.props.url);
    if (win.props.nodeId) {
      const node = vfsStore.get()[win.props.nodeId];
      if (node) void vfs.readBlob(node.id).then((b) => b && go(URL.createObjectURL(b)));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [win.props.query, win.props.nodeId, win.props.url]);

  const move = (d: -1 | 1) =>
    setTabs((list) =>
      list.map((x, i) =>
        i === active
          ? { ...x, index: Math.min(Math.max(x.index + d, 0), x.history.length - 1) }
          : x,
      ),
    );
  const bookmarked = bookmarks.some((b) => b.url === url);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    go(address);
  };
  const btn =
    "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors hover:bg-foreground/10 disabled:opacity-30 disabled:hover:bg-transparent";

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-end gap-1 overflow-x-auto bg-card/60 px-2 pt-1.5">
        {tabs.map((x, i) => {
          const u = x.history[x.index] ?? HOME;
          return (
            <div
              key={x.id}
              className={`group flex max-w-44 min-w-28 items-center gap-1.5 rounded-t-lg px-3 py-1.5 text-xs ${i === active ? "bg-background font-semibold" : "text-muted-foreground hover:bg-foreground/5"}`}
            >
              <button
                type="button"
                onClick={() => setActive(i)}
                className="flex min-w-0 flex-1 items-center gap-1.5"
              >
                <Globe className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">
                  {u === HOME
                    ? t("Nouvel onglet", "New Tab")
                    : u.replace(/^https?:\/\/(www\.)?/, "")}
                </span>
              </button>
              {tabs.length > 1 && (
                <button
                  type="button"
                  aria-label={t("Fermer l'onglet", "Close tab")}
                  onClick={() => {
                    setTabs((l) => l.filter((y) => y.id !== x.id));
                    setActive((a) => Math.max(0, a >= i ? a - 1 : a));
                  }}
                  className="rounded p-0.5 opacity-0 hover:bg-foreground/10 group-hover:opacity-100"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>
          );
        })}
        <button
          type="button"
          onClick={() => {
            setTabs((l) => [...l, newTab()]);
            setActive(tabs.length);
          }}
          aria-label={t("Nouvel onglet", "New tab")}
          className="mb-0.5 rounded-lg p-1.5 hover:bg-foreground/10"
        >
          <Plus className="h-4 w-4" />
        </button>
      </div>
      <form
        onSubmit={submit}
        className="flex items-center gap-1 border-b border-border bg-background px-2 py-1.5"
      >
        <button
          type="button"
          className={btn}
          disabled={tab.index === 0}
          onClick={() => move(-1)}
          aria-label={t("Precedent", "Back")}
        >
          <ArrowLeft className="h-4 w-4" />
        </button>
        <button
          type="button"
          className={btn}
          disabled={tab.index >= tab.history.length - 1}
          onClick={() => move(1)}
          aria-label={t("Suivant", "Forward")}
        >
          <ArrowRight className="h-4 w-4" />
        </button>
        <button
          type="button"
          className={btn}
          onClick={() =>
            setTabs((l) => l.map((x, i) => (i === active ? { ...x, reload: x.reload + 1 } : x)))
          }
          aria-label={t("Recharger", "Reload")}
        >
          <RotateCw className="h-4 w-4" />
        </button>
        <button
          type="button"
          className={btn}
          onClick={() => go(HOME)}
          aria-label={t("Accueil", "Home")}
        >
          <Home className="h-4 w-4" />
        </button>
        <label className="mx-1 flex min-w-0 flex-1 items-center gap-2 rounded-full border border-input bg-secondary/60 px-3 py-1.5">
          <Search className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
          <input
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            onFocus={(e) => e.currentTarget.select()}
            placeholder={t("Rechercher ou saisir une adresse", "Search or enter an address")}
            aria-label={t("Adresse", "Address")}
            className="min-w-0 flex-1 bg-transparent text-sm outline-hidden"
          />
        </label>
        <button
          type="button"
          className={`${btn} ${bookmarked ? "text-amber-400" : ""}`}
          onClick={() =>
            url !== HOME &&
            bookmarksStore.set((l) =>
              bookmarked
                ? l.filter((b) => b.url !== url)
                : [...l, { title: url.replace(/^https?:\/\/(www\.)?/, "").slice(0, 24), url }],
            )
          }
          aria-label={t("Favori", "Bookmark")}
        >
          <Star className="h-4 w-4" fill={bookmarked ? "currentColor" : "none"} />
        </button>
        {url !== HOME && (
          <a
            href={url}
            target="_blank"
            rel="noreferrer"
            className={btn}
            aria-label={t("Ouvrir dans un nouvel onglet", "Open in a new tab")}
          >
            <ExternalLink className="h-4 w-4" />
          </a>
        )}
      </form>
      <div className="flex gap-1 overflow-x-auto border-b border-border bg-card/40 px-2 py-1">
        {bookmarks.map((b) => (
          <button
            key={b.url}
            type="button"
            onClick={() => go(b.url)}
            className="shrink-0 rounded-md px-2.5 py-1 text-xs hover:bg-foreground/10"
          >
            {b.title}
          </button>
        ))}
      </div>
      <div className="relative min-h-0 flex-1">
        {tabs.map((x, i) => {
          const u = x.history[x.index] ?? HOME;
          return (
            <div key={x.id} className={i === active ? "absolute inset-0" : "hidden"}>
              {u === HOME ? (
                <div className="flex h-full flex-col items-center justify-center gap-6 overflow-auto p-6 text-center">
                  <Globe className="h-14 w-14 text-primary" />
                  <p className="font-display text-2xl font-black uppercase">
                    {t("Navigateur ObedOS", "ObedOS Browser")}
                  </p>
                  <div className="grid w-full max-w-md grid-cols-2 gap-3 @lg:grid-cols-4">
                    {bookmarks.slice(0, 8).map((b) => (
                      <button
                        key={b.url}
                        type="button"
                        onClick={() => go(b.url)}
                        className="rounded-2xl border border-border bg-card p-4 text-sm font-semibold transition-transform hover:scale-105 hover:border-primary"
                      >
                        {b.title}
                      </button>
                    ))}
                  </div>
                  {notice && (
                    <p className="max-w-md text-xs text-muted-foreground">
                      {t(
                        'Certains sites refusent d\'etre affiches dans une page. Utilise alors le bouton "Ouvrir dans un nouvel onglet". Les recherches utilisent Wikipedia.',
                        'Some sites refuse to be shown inside a page. Use the "Open in a new tab" button then. Searches use Wikipedia.',
                      )}{" "}
                      <button type="button" onClick={() => setNotice(false)} className="underline">
                        OK
                      </button>
                    </p>
                  )}
                </div>
              ) : (
                <iframe
                  key={x.reload}
                  title={u}
                  src={u}
                  sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-downloads"
                  referrerPolicy="no-referrer"
                  className="h-full w-full bg-white"
                />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
