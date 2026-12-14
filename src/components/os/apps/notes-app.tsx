import { motion } from "motion/react";
import { FolderDown, Pin, Plus, Search, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { useT } from "@/lib/i18n-os";
import { notesStore } from "@/lib/os-data";
import { uid } from "@/lib/store";
import { useSystem } from "@/lib/system";
import { vfs } from "@/lib/vfs";

export function NotesApp() {
  const t = useT();
  const sys = useSystem();
  const notes = notesStore.use();
  const [id, setId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const sorted = useMemo(
    () =>
      [...notes]
        .filter((n) => `${n.title} ${n.body}`.toLowerCase().includes(query.toLowerCase()))
        .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.updated - a.updated),
    [notes, query],
  );
  const current = notes.find((n) => n.id === (id ?? sorted[0]?.id));
  const patch = (changes: Partial<(typeof notes)[number]>) =>
    current &&
    notesStore.set((l) =>
      l.map((n) => (n.id === current.id ? { ...n, ...changes, updated: Date.now() } : n)),
    );
  const create = () => {
    const note = { id: uid(), title: "", body: "", pinned: false, updated: Date.now() };
    notesStore.set((l) => [note, ...l]);
    setId(note.id);
  };

  return (
    <div className="flex h-full">
      <aside className="flex w-56 shrink-0 flex-col border-r border-border bg-card/50 @2xl:w-64">
        <div className="flex items-center gap-2 p-2">
          <label className="flex flex-1 items-center gap-2 rounded-lg border border-input bg-background px-2.5 py-1.5">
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
            onClick={create}
            aria-label={t("Nouvelle note", "New note")}
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>
        <ul className="min-h-0 flex-1 overflow-auto px-2 pb-2">
          {sorted.map((n) => (
            <motion.li layout key={n.id}>
              <button
                type="button"
                onClick={() => setId(n.id)}
                className={`mb-1 w-full rounded-xl px-3 py-2 text-left transition-colors ${current?.id === n.id ? "bg-primary/20" : "hover:bg-foreground/5"}`}
              >
                <p className="flex items-center gap-1 truncate text-sm font-semibold">
                  {n.pinned && <Pin className="h-3 w-3 shrink-0 text-primary" />}
                  {n.title || t("Nouvelle note", "New note")}
                </p>
                <p className="truncate text-xs text-muted-foreground">
                  {new Date(n.updated).toLocaleDateString()} -{" "}
                  {n.body.split("\n")[0] || t("Aucun texte", "No text")}
                </p>
              </button>
            </motion.li>
          ))}
        </ul>
      </aside>
      {current ? (
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex items-center justify-end gap-1 border-b border-border px-3 py-1.5">
            <button
              type="button"
              onClick={() => patch({ pinned: !current.pinned })}
              aria-pressed={current.pinned}
              aria-label={t("Epingler", "Pin")}
              className={`rounded-lg p-2 hover:bg-foreground/10 ${current.pinned ? "text-primary" : ""}`}
            >
              <Pin className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                vfs.writeText(
                  "documents",
                  `${current.title || "Note"}.txt`,
                  `${current.title}\n\n${current.body}`,
                );
                sys.notify({
                  title: t("Note enregistree dans Documents", "Note saved to Documents"),
                  app: "notes",
                });
              }}
              aria-label={t("Exporter vers Documents", "Export to Documents")}
              className="rounded-lg p-2 hover:bg-foreground/10"
            >
              <FolderDown className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                notesStore.set((l) => l.filter((n) => n.id !== current.id));
                setId(null);
              }}
              aria-label={t("Supprimer", "Delete")}
              className="rounded-lg p-2 hover:bg-destructive/20 hover:text-destructive"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
          <input
            value={current.title}
            onChange={(e) => patch({ title: e.target.value })}
            placeholder={t("Titre", "Title")}
            aria-label={t("Titre", "Title")}
            className="bg-transparent px-6 pt-5 text-2xl font-bold outline-hidden"
          />
          <textarea
            value={current.body}
            onChange={(e) => patch({ body: e.target.value })}
            placeholder={t("Ecris ici...", "Write here...")}
            aria-label={t("Texte de la note", "Note text")}
            className="min-h-0 flex-1 resize-none bg-transparent px-6 py-3 leading-relaxed outline-hidden"
          />
        </div>
      ) : (
        <div className="flex flex-1 items-center justify-center text-sm text-muted-foreground">
          {t("Aucune note. Cree-en une avec +.", "No notes. Create one with +.")}
        </div>
      )}
    </div>
  );
}
