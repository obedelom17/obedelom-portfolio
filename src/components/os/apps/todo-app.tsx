import { AnimatePresence, motion } from "motion/react";
import { Check, Flag, Plus, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { useT } from "@/lib/i18n-os";
import { todosStore } from "@/lib/os-data";
import { uid } from "@/lib/store";

type Filter = "all" | "today" | "done";

export function TodoApp() {
  const t = useT();
  const todos = todosStore.use();
  const [filter, setFilter] = useState<Filter>("all");
  const [text, setText] = useState("");
  const [due, setDue] = useState("");
  const [priority, setPriority] = useState<0 | 1 | 2>(0);
  const todayKey = new Date().toISOString().slice(0, 10);
  const shown = todos
    .filter((x) =>
      filter === "done" ? x.done : filter === "today" ? !x.done && x.due === todayKey : true,
    )
    .sort(
      (a, b) => Number(a.done) - Number(b.done) || b.priority - a.priority || a.created - b.created,
    );
  const done = todos.filter((x) => x.done).length;
  const pct = todos.length ? Math.round((done / todos.length) * 100) : 0;
  const colors = ["text-muted-foreground", "text-amber-500", "text-red-500"];

  const add = (e: FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    todosStore.set((l) => [
      ...l,
      { id: uid(), text: text.trim(), done: false, due, priority, created: Date.now() },
    ]);
    setText("");
    setDue("");
    setPriority(0);
  };
  const toggle = (id: string) =>
    todosStore.set((l) => l.map((x) => (x.id === id ? { ...x, done: !x.done } : x)));

  return (
    <div className="flex h-full flex-col">
      <div className="border-b border-border bg-card/60 p-4">
        <div className="flex items-center gap-4">
          <svg viewBox="0 0 36 36" className="h-14 w-14 -rotate-90" aria-hidden>
            <circle
              cx="18"
              cy="18"
              r="15"
              fill="none"
              stroke="currentColor"
              strokeOpacity="0.15"
              strokeWidth="4"
            />
            <motion.circle
              cx="18"
              cy="18"
              r="15"
              fill="none"
              stroke="var(--primary)"
              strokeWidth="4"
              strokeLinecap="round"
              strokeDasharray={94.2}
              initial={false}
              animate={{ strokeDashoffset: 94.2 - (94.2 * pct) / 100 }}
            />
          </svg>
          <div>
            <p className="text-2xl font-bold tabular-nums">{pct}%</p>
            <p className="text-xs text-muted-foreground">
              {done} / {todos.length} {t("terminees", "done")}
            </p>
          </div>
          <div className="ml-auto flex gap-1">
            {(
              [
                ["all", t("Toutes", "All")],
                ["today", t("Aujourd'hui", "Today")],
                ["done", t("Terminees", "Done")],
              ] as const
            ).map(([f, label]) => (
              <button
                key={f}
                type="button"
                onClick={() => setFilter(f)}
                aria-pressed={filter === f}
                className={`rounded-full px-3 py-1 text-xs font-semibold ${filter === f ? "bg-primary text-primary-foreground" : "bg-secondary"}`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        <form onSubmit={add} className="mt-4 flex flex-wrap gap-2">
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={t("Nouveau rappel...", "New reminder...")}
            aria-label={t("Nouveau rappel", "New reminder")}
            className="min-w-40 flex-1 rounded-lg border border-input bg-background px-3 py-2 text-sm outline-hidden focus:border-primary"
          />
          <input
            type="date"
            value={due}
            onChange={(e) => setDue(e.target.value)}
            aria-label="Date"
            className="rounded-lg border border-input bg-background px-2 py-2 text-sm"
          />
          <select
            value={priority}
            onChange={(e) => setPriority(Number(e.target.value) as 0 | 1 | 2)}
            aria-label={t("Priorite", "Priority")}
            className="rounded-lg border border-input bg-background px-2 py-2 text-sm"
          >
            <option value={0}>{t("Normale", "Normal")}</option>
            <option value={1}>{t("Moyenne", "Medium")}</option>
            <option value={2}>{t("Haute", "High")}</option>
          </select>
          <button
            type="submit"
            aria-label={t("Ajouter", "Add")}
            className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground"
          >
            <Plus className="h-4 w-4" />
          </button>
        </form>
      </div>
      <ul className="min-h-0 flex-1 overflow-auto p-3">
        <AnimatePresence initial={false}>
          {shown.map((x) => (
            <motion.li
              key={x.id}
              layout
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, x: 40 }}
              className="group flex items-center gap-3 rounded-xl px-3 py-2.5 hover:bg-foreground/5"
            >
              <button
                type="button"
                onClick={() => toggle(x.id)}
                aria-label={x.text}
                aria-pressed={x.done}
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition-colors ${x.done ? "border-primary bg-primary text-primary-foreground" : "border-muted-foreground/40"}`}
              >
                {x.done && <Check className="h-3.5 w-3.5" />}
              </button>
              <span
                className={`min-w-0 flex-1 ${x.done ? "text-muted-foreground line-through" : ""}`}
              >
                {x.text}
                {x.due && <span className="ml-2 text-xs text-muted-foreground">{x.due}</span>}
              </span>
              {x.priority > 0 && <Flag className={`h-4 w-4 ${colors[x.priority]}`} />}
              <button
                type="button"
                onClick={() => todosStore.set((l) => l.filter((y) => y.id !== x.id))}
                aria-label={t("Supprimer", "Delete")}
                className="rounded p-1 opacity-0 transition-opacity hover:text-destructive group-hover:opacity-100"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </motion.li>
          ))}
        </AnimatePresence>
        {shown.length === 0 && (
          <p className="mt-12 text-center text-sm text-muted-foreground">
            {t("Rien ici pour le moment.", "Nothing here yet.")}
          </p>
        )}
      </ul>
    </div>
  );
}
