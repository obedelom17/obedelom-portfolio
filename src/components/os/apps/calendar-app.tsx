import { ChevronLeft, ChevronRight, Plus, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { useApp } from "@/lib/app-context";
import { useT } from "@/lib/i18n-os";
import { eventsStore } from "@/lib/os-data";
import { uid } from "@/lib/store";

const COLORS = ["#10b981", "#3b82f6", "#f59e0b", "#ef4444", "#8b5cf6", "#ec4899"];
const key = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** Easter Sunday (Meeus/Jones/Butcher algorithm). */
function easter(year: number): Date {
  const a = year % 19,
    b = Math.floor(year / 100),
    c = year % 100,
    d = Math.floor(b / 4),
    e = b % 4,
    f = Math.floor((b + 8) / 25),
    g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30,
    i = Math.floor(c / 4),
    k = c % 4,
    l = (32 + 2 * e + 2 * i - h - k) % 7,
    m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31),
    day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(year, month - 1, day);
}

function holidays(year: number, fr: boolean): Record<string, string> {
  const e = easter(year);
  const plus = (n: number) => new Date(e.getFullYear(), e.getMonth(), e.getDate() + n);
  const list: [Date, string, string][] = [
    [new Date(year, 0, 1), "Nouvel An", "New Year"],
    [new Date(year, 0, 13), "Jour de la Liberation", "Liberation Day"],
    [plus(1), "Lundi de Paques", "Easter Monday"],
    [new Date(year, 3, 27), "Fete de l'Independance", "Independence Day"],
    [new Date(year, 4, 1), "Fete du Travail", "Labour Day"],
    [plus(39), "Ascension", "Ascension"],
    [plus(50), "Lundi de Pentecote", "Whit Monday"],
    [new Date(year, 7, 15), "Assomption", "Assumption"],
    [new Date(year, 10, 1), "Toussaint", "All Saints"],
    [new Date(year, 11, 25), "Noel", "Christmas"],
  ];
  return Object.fromEntries(list.map(([d, f, n]) => [key(d), fr ? f : n]));
}

export function CalendarApp() {
  const t = useT();
  const { lang } = useApp();
  const events = eventsStore.use();
  const [cursor, setCursor] = useState(
    () => new Date(new Date().getFullYear(), new Date().getMonth(), 1),
  );
  const [selected, setSelected] = useState(() => key(new Date()));
  const [title, setTitle] = useState("");
  const [time, setTime] = useState("09:00");
  const [color, setColor] = useState(COLORS[0]!);
  const todayKey = key(new Date());
  const hol = useMemo(() => holidays(cursor.getFullYear(), lang === "fr"), [cursor, lang]);
  const cells = useMemo(() => {
    const first = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
    const offset = (first.getDay() + 6) % 7;
    return Array.from(
      { length: 42 },
      (_, i) => new Date(cursor.getFullYear(), cursor.getMonth(), i - offset + 1),
    );
  }, [cursor]);
  const label = new Intl.DateTimeFormat(lang === "fr" ? "fr-FR" : "en-GB", {
    month: "long",
    year: "numeric",
  }).format(cursor);
  const heads =
    lang === "fr"
      ? ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"]
      : ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const dayEvents = events
    .filter((e) => e.date === selected)
    .sort((a, b) => a.time.localeCompare(b.time));
  const shift = (n: number) => setCursor((c) => new Date(c.getFullYear(), c.getMonth() + n, 1));
  const allHolidays = useMemo(
    () => ({
      ...holidays(cursor.getFullYear() - 1, lang === "fr"),
      ...hol,
      ...holidays(cursor.getFullYear() + 1, lang === "fr"),
    }),
    [cursor, hol, lang],
  );

  return (
    <div className="flex h-full flex-col @3xl:flex-row">
      <div className="flex min-h-0 min-w-0 flex-1 flex-col p-3">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-xl font-bold capitalize">{label}</h2>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => shift(-1)}
              aria-label="Previous month"
              className="rounded-lg p-2 hover:bg-foreground/10"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                setCursor(new Date(new Date().getFullYear(), new Date().getMonth(), 1));
                setSelected(todayKey);
              }}
              className="rounded-lg px-3 py-1.5 text-xs font-semibold hover:bg-foreground/10"
            >
              {t("Aujourd'hui", "Today")}
            </button>
            <button
              type="button"
              onClick={() => shift(1)}
              aria-label="Next month"
              className="rounded-lg p-2 hover:bg-foreground/10"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
        <div className="grid grid-cols-7 text-center">
          {heads.map((h) => (
            <span key={h} className="label-mono py-1 text-muted-foreground">
              {h}
            </span>
          ))}
        </div>
        <div className="grid min-h-0 flex-1 grid-cols-7 grid-rows-6 gap-px overflow-hidden rounded-xl border border-border bg-border">
          {cells.map((d) => {
            const k = key(d);
            const inMonth = d.getMonth() === cursor.getMonth();
            const evs = events.filter((e) => e.date === k);
            return (
              <button
                key={k}
                type="button"
                onClick={() => setSelected(k)}
                className={`flex min-h-0 flex-col items-start gap-0.5 overflow-hidden bg-card p-1 text-left transition-colors hover:bg-secondary ${inMonth ? "" : "opacity-40"} ${selected === k ? "ring-2 ring-inset ring-primary" : ""}`}
              >
                <span
                  className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold tabular-nums ${k === todayKey ? "bg-primary text-primary-foreground" : allHolidays[k] ? "text-destructive" : ""}`}
                >
                  {d.getDate()}
                </span>
                {allHolidays[k] && (
                  <span className="hidden w-full truncate text-[10px] text-destructive @xl:block">
                    {allHolidays[k]}
                  </span>
                )}
                {evs.slice(0, 2).map((e) => (
                  <span
                    key={e.id}
                    style={{ background: e.color }}
                    className="hidden w-full truncate rounded px-1 text-[10px] text-white @xl:block"
                  >
                    {e.title}
                  </span>
                ))}
                {evs.length > 0 && (
                  <span className="flex gap-0.5 @xl:hidden">
                    {evs.slice(0, 3).map((e) => (
                      <span
                        key={e.id}
                        style={{ background: e.color }}
                        className="h-1.5 w-1.5 rounded-full"
                      />
                    ))}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
      <aside className="flex w-full shrink-0 flex-col border-t border-border bg-card/50 p-3 @3xl:w-72 @3xl:border-l @3xl:border-t-0">
        <p className="text-sm font-semibold">
          {new Intl.DateTimeFormat(lang === "fr" ? "fr-FR" : "en-GB", {
            weekday: "long",
            day: "numeric",
            month: "long",
          }).format(new Date(`${selected}T12:00:00`))}
        </p>
        {allHolidays[selected] && (
          <p className="mt-1 text-xs font-semibold text-destructive">{allHolidays[selected]}</p>
        )}
        <ul className="my-3 min-h-0 flex-1 space-y-2 overflow-auto">
          {dayEvents.length === 0 && (
            <li className="text-sm text-muted-foreground">{t("Aucun evenement", "No events")}</li>
          )}
          {dayEvents.map((e) => (
            <li key={e.id} className="flex items-center gap-2 rounded-xl bg-secondary p-2.5">
              <span style={{ background: e.color }} className="h-8 w-1.5 rounded-full" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold">{e.title}</span>
                <span className="text-xs text-muted-foreground">{e.time}</span>
              </span>
              <button
                type="button"
                onClick={() => eventsStore.set((l) => l.filter((x) => x.id !== e.id))}
                aria-label={t("Supprimer", "Delete")}
                className="rounded p-1 hover:text-destructive"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
        <form
          onSubmit={(ev) => {
            ev.preventDefault();
            if (!title.trim()) return;
            eventsStore.set((l) => [
              ...l,
              { id: uid(), title: title.trim(), date: selected, time, color },
            ]);
            setTitle("");
          }}
          className="space-y-2"
        >
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={t("Nouvel evenement", "New event")}
            aria-label={t("Titre de l'evenement", "Event title")}
            className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-hidden focus:border-primary"
          />
          <div className="flex items-center gap-2">
            <input
              type="time"
              value={time}
              onChange={(e) => setTime(e.target.value)}
              aria-label={t("Heure", "Time")}
              className="rounded-lg border border-input bg-background px-2 py-1.5 text-sm"
            />
            <div className="flex flex-1 justify-end gap-1.5">
              {COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  aria-label={c}
                  aria-pressed={color === c}
                  style={{ background: c }}
                  className={`h-5 w-5 rounded-full ring-offset-2 ring-offset-card ${color === c ? "ring-2 ring-foreground" : ""}`}
                />
              ))}
            </div>
            <button
              type="submit"
              aria-label={t("Ajouter", "Add")}
              className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
        </form>
      </aside>
    </div>
  );
}
