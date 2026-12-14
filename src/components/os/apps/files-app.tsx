import {
  ArrowDownAZ,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Download,
  FilePlus,
  FolderPlus,
  Grid3x3,
  List,
  Search,
  Trash2,
  Upload,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState, type DragEvent } from "react";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import { useClockFormat, useT } from "@/lib/i18n-os";
import { useOs, useWin } from "@/lib/os";
import { createStore } from "@/lib/store";
import {
  childrenOf,
  formatSize,
  HOME_DIRS,
  kindOf,
  NODE_DND,
  pathOf,
  ROOT,
  TRASH,
  trashedNodes,
  vfs,
  vfsStore,
  type VNode,
} from "@/lib/vfs";
import { FileGlyph } from "../file-glyph";
import { usePrompt } from "../prompt";

const clipboard = createStore<{ ids: string[]; cut: boolean }>(null, { ids: [], cut: false });
const NAMES: Record<string, [string, string]> = {
  desktop: ["Bureau", "Desktop"],
  documents: ["Documents", "Documents"],
  pictures: ["Images", "Pictures"],
  music: ["Musique", "Music"],
  videos: ["Videos", "Videos"],
  downloads: ["Telechargements", "Downloads"],
  portfolio: ["Portfolio", "Portfolio"],
  [TRASH]: ["Corbeille", "Trash"],
  [ROOT]: ["Disque", "Disk"],
};

type Sort = "name" | "date" | "size" | "kind";

export function FilesApp() {
  const t = useT();
  const os = useOs();
  const win = useWin();
  const f = useClockFormat();
  const { ask, confirm } = usePrompt();
  const tree = vfsStore.use();
  const clip = clipboard.use();
  const [cwd, setCwd] = useState<string>(win.props.dir ?? "documents");
  const [back, setBack] = useState<string[]>([]);
  const [fwd, setFwd] = useState<string[]>([]);
  const [view, setView] = useState<"grid" | "list">("grid");
  const [sort, setSort] = useState<Sort>("name");
  const [query, setQuery] = useState("");
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [dropTarget, setDropTarget] = useState<string | null>(null);
  const upload = useRef<HTMLInputElement>(null);
  const area = useRef<HTMLDivElement>(null);

  const go = (id: string) => {
    if (id === cwd) return;
    setBack((b) => [...b, cwd]);
    setFwd([]);
    setCwd(id);
    setSel(new Set());
    setQuery("");
  };
  useEffect(() => {
    if (win.props.dir && win.props.dir !== cwd) go(win.props.dir);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [win.props.dir]);

  const dirName = (id: string) =>
    NAMES[id] ? t(NAMES[id][0], NAMES[id][1]) : (tree[id]?.name ?? "");
  useEffect(() => win.setTitle(`${t("Fichiers", "Files")} - ${dirName(cwd)}`), [cwd, t]); // eslint-disable-line react-hooks/exhaustive-deps

  const inTrash = cwd === TRASH;
  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list: VNode[] = inTrash
      ? trashedNodes(tree)
      : q
        ? Object.values(tree).filter(
            (n) => !n.trashed && n.parent !== null && n.name.toLowerCase().includes(q),
          )
        : childrenOf(tree, cwd);
    if (q && inTrash) list = list.filter((n) => n.name.toLowerCase().includes(q));
    const by: Record<Sort, (a: VNode, b: VNode) => number> = {
      name: (a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }),
      date: (a, b) => b.modified - a.modified,
      size: (a, b) => b.size - a.size,
      kind: (a, b) => kindOf(a).localeCompare(kindOf(b)),
    };
    return [...list].sort((a, b) =>
      a.kind === b.kind ? by[sort](a, b) : a.kind === "dir" ? -1 : 1,
    );
  }, [tree, cwd, query, sort, inTrash]);

  const crumbs = useMemo(() => {
    if (inTrash) return [{ id: TRASH, label: dirName(TRASH) }];
    const out: { id: string; label: string }[] = [];
    let cur: VNode | undefined = tree[cwd];
    while (cur) {
      out.unshift({ id: cur.id, label: cur.id === ROOT ? dirName(ROOT) : dirName(cur.id) });
      cur = cur.parent ? tree[cur.parent] : undefined;
    }
    return out;
  }, [tree, cwd, inTrash]); // eslint-disable-line react-hooks/exhaustive-deps

  const select = (id: string, e: { ctrlKey: boolean; metaKey: boolean; shiftKey: boolean }) => {
    setSel((cur) => {
      if (e.ctrlKey || e.metaKey) {
        const next = new Set(cur);
        if (next.has(id)) next.delete(id);
        else next.add(id);
        return next;
      }
      if (e.shiftKey && cur.size) {
        const ids = items.map((n) => n.id);
        const a = ids.indexOf([...cur][0] ?? id);
        const b = ids.indexOf(id);
        return new Set(ids.slice(Math.min(a, b), Math.max(a, b) + 1));
      }
      return new Set([id]);
    });
  };

  const open = (n: VNode) => (inTrash ? undefined : os.openNode(n));
  const rename = async (n: VNode) => {
    const name = await ask(t("Renommer", "Rename"), n.name);
    if (name) vfs.rename(n.id, name);
  };
  const remove = async (ids: string[]) => {
    if (inTrash) {
      if (
        await confirm(
          t("Supprimer definitivement ?", "Delete permanently?"),
          t("Cette action est irreversible.", "This cannot be undone."),
        )
      )
        ids.forEach(vfs.remove);
    } else ids.forEach(vfs.trash);
    setSel(new Set());
  };
  const paste = async () => {
    for (const id of clip.ids) {
      if (clip.cut) vfs.move(id, cwd);
      else await vfs.copy(id, cwd);
    }
    if (clip.cut) clipboard.set({ ids: [], cut: false });
  };
  const download = async (n: VNode) => {
    const blob = await vfs.readBlob(n.id);
    if (!blob) return;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = n.name;
    a.click();
    URL.revokeObjectURL(a.href);
  };
  const importFiles = async (files: FileList | File[]) => {
    for (const file of Array.from(files)) await vfs.importFile(inTrash ? "documents" : cwd, file);
  };

  const onKey = (e: React.KeyboardEvent) => {
    const ids = [...sel];
    const mod = e.ctrlKey || e.metaKey;
    if (e.target instanceof HTMLInputElement) return;
    if (e.key === "Enter" && ids[0] && tree[ids[0]]) open(tree[ids[0]]!);
    else if (e.key === "Delete" || (e.key === "Backspace" && mod)) void remove(ids);
    else if (e.key === "F2" && ids[0] && tree[ids[0]]) void rename(tree[ids[0]]!);
    else if (mod && e.key === "a") {
      e.preventDefault();
      setSel(new Set(items.map((n) => n.id)));
    } else if (mod && e.key === "c") clipboard.set({ ids, cut: false });
    else if (mod && e.key === "x") clipboard.set({ ids, cut: true });
    else if (mod && e.key === "v") void paste();
  };

  const dragStart = (e: DragEvent, n: VNode) => {
    e.dataTransfer.setData(NODE_DND, n.id);
    e.dataTransfer.effectAllowed = "move";
  };
  const dropOn = (e: DragEvent, target: string) => {
    e.preventDefault();
    e.stopPropagation();
    setDropTarget(null);
    const id = e.dataTransfer.getData(NODE_DND);
    if (id) {
      const ids = sel.has(id) ? [...sel] : [id];
      ids.forEach((x) => (target === TRASH ? vfs.trash(x) : vfs.move(x, target)));
    } else if (e.dataTransfer.files.length && target !== TRASH)
      void Promise.all(
        Array.from(e.dataTransfer.files).map((file) => vfs.importFile(target, file)),
      );
  };
  const dropProps = (target: string) => ({
    onDragOver: (e: DragEvent) => {
      e.preventDefault();
      setDropTarget(target);
    },
    onDragLeave: () => setDropTarget((c) => (c === target ? null : c)),
    onDrop: (e: DragEvent) => dropOn(e, target),
  });

  const nodeMenu = (n: VNode) => (
    <ContextMenuContent>
      {inTrash ? (
        <>
          <ContextMenuItem onSelect={() => vfs.restore(n.id)}>
            {t("Restaurer", "Restore")}
          </ContextMenuItem>
          <ContextMenuItem onSelect={() => remove([n.id])}>
            {t("Supprimer definitivement", "Delete Permanently")}
          </ContextMenuItem>
        </>
      ) : (
        <>
          <ContextMenuItem onSelect={() => open(n)}>{t("Ouvrir", "Open")}</ContextMenuItem>
          {n.kind === "file" &&
            ["textedit", "code"].map((app) => (
              <ContextMenuItem
                key={app}
                onSelect={() => os.open(app, { nodeId: n.id }, { key: n.id })}
              >
                {app === "code"
                  ? t("Ouvrir avec Code", "Open with Code")
                  : t("Ouvrir avec l'editeur", "Open with Text Editor")}
              </ContextMenuItem>
            ))}
          <ContextMenuSeparator />
          <ContextMenuItem onSelect={() => rename(n)}>{t("Renommer", "Rename")}</ContextMenuItem>
          <ContextMenuItem onSelect={() => clipboard.set({ ids: [n.id], cut: false })}>
            {t("Copier", "Copy")}
          </ContextMenuItem>
          <ContextMenuItem onSelect={() => clipboard.set({ ids: [n.id], cut: true })}>
            {t("Couper", "Cut")}
          </ContextMenuItem>
          <ContextMenuItem onSelect={() => void vfs.copy(n.id, n.parent ?? cwd)}>
            {t("Dupliquer", "Duplicate")}
          </ContextMenuItem>
          {n.kind === "file" && (
            <ContextMenuItem onSelect={() => download(n)}>
              {t("Telecharger", "Download")}
            </ContextMenuItem>
          )}
          <ContextMenuSeparator />
          <ContextMenuItem onSelect={() => remove(sel.has(n.id) ? [...sel] : [n.id])}>
            {t("Mettre a la corbeille", "Move to Trash")}
          </ContextMenuItem>
        </>
      )}
    </ContextMenuContent>
  );

  const side = [...HOME_DIRS.map((d) => d.id as string), TRASH];
  const total = items.reduce((sum, n) => sum + n.size, 0);
  const only = sel.size === 1 ? tree[[...sel][0] ?? ""] : undefined;
  const btn =
    "flex h-8 w-8 items-center justify-center rounded-lg transition-colors hover:bg-foreground/10 disabled:opacity-30 disabled:hover:bg-transparent";

  return (
    <div className="flex h-full flex-col outline-hidden" tabIndex={0} onKeyDown={onKey}>
      <input
        ref={upload}
        type="file"
        multiple
        hidden
        onChange={(e) =>
          e.target.files && void importFiles(e.target.files).then(() => (e.target.value = ""))
        }
      />
      <div className="flex flex-wrap items-center gap-1.5 border-b border-border bg-card/60 px-3 py-2">
        <button
          type="button"
          className={btn}
          disabled={!back.length}
          onClick={() => {
            const b = [...back];
            const prev = b.pop();
            if (prev) {
              setFwd([cwd, ...fwd]);
              setBack(b);
              setCwd(prev);
              setSel(new Set());
            }
          }}
          aria-label={t("Precedent", "Back")}
        >
          <ArrowLeft className="h-4 w-4" />
        </button>
        <button
          type="button"
          className={btn}
          disabled={!fwd.length}
          onClick={() => {
            const [next, ...rest] = fwd;
            if (next) {
              setBack([...back, cwd]);
              setFwd(rest);
              setCwd(next);
              setSel(new Set());
            }
          }}
          aria-label={t("Suivant", "Forward")}
        >
          <ArrowRight className="h-4 w-4" />
        </button>
        <button
          type="button"
          className={btn}
          disabled={inTrash || !tree[cwd]?.parent}
          onClick={() => tree[cwd]?.parent && go(tree[cwd]!.parent!)}
          aria-label={t("Dossier parent", "Parent folder")}
        >
          <ArrowUp className="h-4 w-4" />
        </button>
        <nav
          className="flex min-w-0 flex-1 items-center gap-1 overflow-hidden px-2 text-sm"
          aria-label="Breadcrumb"
        >
          {crumbs.map((c, i) => (
            <span key={c.id} className="flex items-center gap-1">
              {i > 0 && <span className="text-muted-foreground">/</span>}
              <button
                type="button"
                onClick={() => go(c.id)}
                className="truncate rounded px-1 font-medium hover:bg-foreground/10"
              >
                {c.label}
              </button>
            </span>
          ))}
        </nav>
        <label className="flex items-center gap-2 rounded-lg border border-input bg-background px-2.5 py-1.5">
          <Search className="h-3.5 w-3.5 text-muted-foreground" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("Rechercher", "Search")}
            aria-label={t("Rechercher", "Search")}
            className="w-28 bg-transparent text-sm outline-hidden"
          />
        </label>
        <button
          type="button"
          className={btn}
          onClick={() => setView(view === "grid" ? "list" : "grid")}
          aria-label={t("Changer d'affichage", "Switch view")}
        >
          {view === "grid" ? <List className="h-4 w-4" /> : <Grid3x3 className="h-4 w-4" />}
        </button>
        <label className="flex items-center gap-1" title={t("Trier", "Sort")}>
          <ArrowDownAZ className="h-4 w-4 text-muted-foreground" />
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as Sort)}
            aria-label={t("Trier par", "Sort by")}
            className="rounded-md bg-transparent text-xs outline-hidden"
          >
            <option value="name">{t("Nom", "Name")}</option>
            <option value="date">{t("Date", "Date")}</option>
            <option value="size">{t("Taille", "Size")}</option>
            <option value="kind">Type</option>
          </select>
        </label>
        {!inTrash && (
          <>
            <button
              type="button"
              className={btn}
              onClick={async () => {
                const name = await ask(
                  t("Nom du dossier", "Folder name"),
                  t("Nouveau dossier", "New Folder"),
                );
                if (name) vfs.mkdir(cwd, name);
              }}
              aria-label={t("Nouveau dossier", "New Folder")}
            >
              <FolderPlus className="h-4 w-4" />
            </button>
            <button
              type="button"
              className={btn}
              onClick={async () => {
                const name = await ask(
                  t("Nom du fichier", "File name"),
                  t("Sans titre.txt", "Untitled.txt"),
                );
                if (name) vfs.writeText(cwd, name, "");
              }}
              aria-label={t("Nouveau fichier", "New File")}
            >
              <FilePlus className="h-4 w-4" />
            </button>
            <button
              type="button"
              className={btn}
              onClick={() => upload.current?.click()}
              aria-label={t("Importer", "Import")}
            >
              <Upload className="h-4 w-4" />
            </button>
          </>
        )}
        {inTrash && items.length > 0 && (
          <button
            type="button"
            onClick={async () => {
              if (await confirm(t("Vider la corbeille ?", "Empty the Trash?"))) vfs.emptyTrash();
            }}
            className="flex items-center gap-1.5 rounded-lg bg-destructive px-3 py-1.5 text-xs font-semibold text-destructive-foreground"
          >
            <Trash2 className="h-3.5 w-3.5" />
            {t("Vider", "Empty")}
          </button>
        )}
      </div>
      <div className="flex min-h-0 flex-1">
        <aside className="hidden w-44 shrink-0 overflow-auto border-r border-border bg-card/40 p-2 @lg:block">
          <p className="label-mono px-2 pb-1 pt-2 text-muted-foreground">
            {t("Favoris", "Favorites")}
          </p>
          {side.map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => go(id)}
              {...dropProps(id)}
              className={`flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm transition-colors ${cwd === id ? "bg-primary/15 font-semibold text-primary" : "hover:bg-foreground/10"} ${dropTarget === id ? "ring-2 ring-primary" : ""}`}
            >
              {id === TRASH ? (
                <Trash2 className="h-4 w-4" />
              ) : (
                <FileGlyph
                  node={tree[id] ?? ({ id, kind: "dir", mime: "inode/directory" } as VNode)}
                  size={20}
                />
              )}
              <span className="truncate">{dirName(id)}</span>
              {id === TRASH && trashedNodes(tree).length > 0 && (
                <span className="ml-auto text-xs text-muted-foreground">
                  {trashedNodes(tree).length}
                </span>
              )}
            </button>
          ))}
        </aside>
        <ContextMenu>
          <ContextMenuTrigger asChild>
            <div
              ref={area}
              onPointerDown={(e) => e.target === e.currentTarget && setSel(new Set())}
              {...dropProps(cwd)}
              className={`relative min-w-0 flex-1 overflow-auto p-3 ${dropTarget === cwd ? "bg-primary/10" : ""}`}
            >
              {items.length === 0 && (
                <p className="mt-16 text-center text-sm text-muted-foreground">
                  {inTrash
                    ? t("La corbeille est vide", "Trash is empty")
                    : query
                      ? t("Aucun resultat", "No results")
                      : t(
                          "Dossier vide. Glisse des fichiers ici.",
                          "Empty folder. Drop files here.",
                        )}
                </p>
              )}
              {view === "grid" ? (
                <ul className="grid grid-cols-[repeat(auto-fill,minmax(96px,1fr))] gap-2">
                  {items.map((n) => (
                    <li key={n.id}>
                      <ContextMenu>
                        <ContextMenuTrigger asChild>
                          <button
                            type="button"
                            draggable
                            onDragStart={(e) => dragStart(e, n)}
                            {...(n.kind === "dir" && !inTrash ? dropProps(n.id) : {})}
                            onClick={(e) => select(n.id, e)}
                            onDoubleClick={() => open(n)}
                            className={`flex w-full flex-col items-center gap-1.5 rounded-xl p-2 text-center transition-colors ${sel.has(n.id) ? "bg-primary/20 ring-1 ring-primary/60" : "hover:bg-foreground/5"} ${dropTarget === n.id ? "ring-2 ring-primary" : ""} ${clip.cut && clip.ids.includes(n.id) ? "opacity-50" : ""}`}
                          >
                            <FileGlyph node={n} size={56} />
                            <span className="line-clamp-2 w-full break-all text-xs font-medium leading-tight">
                              {n.name}
                            </span>
                          </button>
                        </ContextMenuTrigger>
                        {nodeMenu(n)}
                      </ContextMenu>
                    </li>
                  ))}
                </ul>
              ) : (
                <table className="w-full text-sm">
                  <thead>
                    <tr className="label-mono text-left text-muted-foreground">
                      <th className="px-2 py-1 font-normal">{t("Nom", "Name")}</th>
                      <th className="hidden px-2 py-1 font-normal @xl:table-cell">
                        {t("Modifie", "Modified")}
                      </th>
                      <th className="px-2 py-1 text-right font-normal">{t("Taille", "Size")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((n) => (
                      <ContextMenu key={n.id}>
                        <ContextMenuTrigger asChild>
                          <tr
                            draggable
                            onDragStart={(e) => dragStart(e, n)}
                            {...(n.kind === "dir" && !inTrash ? dropProps(n.id) : {})}
                            onClick={(e) => select(n.id, e)}
                            onDoubleClick={() => open(n)}
                            className={`cursor-default ${sel.has(n.id) ? "bg-primary/20" : "hover:bg-foreground/5"} ${dropTarget === n.id ? "outline outline-2 outline-primary" : ""}`}
                          >
                            <td className="px-2 py-1.5">
                              <span className="flex items-center gap-2">
                                <FileGlyph node={n} size={26} />
                                <span className="truncate">{n.name}</span>
                              </span>
                            </td>
                            <td className="hidden px-2 py-1.5 text-muted-foreground @xl:table-cell">
                              {f.date(new Date(n.modified))}
                            </td>
                            <td className="px-2 py-1.5 text-right text-muted-foreground">
                              {n.kind === "dir" ? "--" : formatSize(n.size)}
                            </td>
                          </tr>
                        </ContextMenuTrigger>
                        {nodeMenu(n)}
                      </ContextMenu>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </ContextMenuTrigger>
          <ContextMenuContent>
            {!inTrash && (
              <ContextMenuItem
                onSelect={async () => {
                  const name = await ask(
                    t("Nom du dossier", "Folder name"),
                    t("Nouveau dossier", "New Folder"),
                  );
                  if (name) vfs.mkdir(cwd, name);
                }}
              >
                {t("Nouveau dossier", "New Folder")}
              </ContextMenuItem>
            )}
            {!inTrash && (
              <ContextMenuItem
                onSelect={async () => {
                  const name = await ask(
                    t("Nom du fichier", "File name"),
                    t("Sans titre.txt", "Untitled.txt"),
                  );
                  if (name) vfs.writeText(cwd, name, "");
                }}
              >
                {t("Nouveau fichier texte", "New Text File")}
              </ContextMenuItem>
            )}
            {!inTrash && (
              <ContextMenuItem disabled={!clip.ids.length} onSelect={() => void paste()}>
                {t("Coller", "Paste")}
              </ContextMenuItem>
            )}
            {!inTrash && (
              <ContextMenuItem onSelect={() => upload.current?.click()}>
                {t("Importer des fichiers...", "Import Files...")}
              </ContextMenuItem>
            )}
            {inTrash && (
              <ContextMenuItem onSelect={() => vfs.emptyTrash()}>
                {t("Vider la corbeille", "Empty Trash")}
              </ContextMenuItem>
            )}
          </ContextMenuContent>
        </ContextMenu>
      </div>
      <div className="flex items-center justify-between gap-3 border-t border-border bg-card/60 px-3 py-1.5 text-xs text-muted-foreground">
        <span className="truncate">
          {only
            ? `${only.name} - ${only.kind === "dir" ? t("Dossier", "Folder") : formatSize(only.size)} - ${pathOf(tree, only.id)}`
            : sel.size > 1
              ? t(`${sel.size} elements selectionnes`, `${sel.size} items selected`)
              : t(`${items.length} elements`, `${items.length} items`)}
        </span>
        <span className="flex items-center gap-1.5">
          {only?.kind === "file" && !inTrash && (
            <button
              type="button"
              onClick={() => download(only)}
              className="flex items-center gap-1 hover:text-foreground"
            >
              <Download className="h-3.5 w-3.5" />
              {t("Telecharger", "Download")}
            </button>
          )}
          <span>{formatSize(total)}</span>
        </span>
      </div>
    </div>
  );
}
