import { useEffect, useState } from "react";
import { blobs } from "./idb";
import { createStore, uid } from "./store";

/** The virtual file system of ObedOS: a tree kept in localStorage, with binary data in IndexedDB. */
export type VNode = {
  id: string;
  parent: string | null;
  name: string;
  kind: "dir" | "file";
  mime: string;
  size: number;
  created: number;
  modified: number;
  text?: string | undefined;
  blob?: boolean | undefined;
  trashed?: { from: string; at: number } | undefined;
  meta?: Record<string, string | number> | undefined;
};
export type Tree = Record<string, VNode>;

export const ROOT = "root";
export const TRASH = "trash";
export const HOME_DIRS = [
  { id: "desktop", name: "Desktop" },
  { id: "documents", name: "Documents" },
  { id: "pictures", name: "Pictures" },
  { id: "music", name: "Music" },
  { id: "videos", name: "Videos" },
  { id: "downloads", name: "Downloads" },
  { id: "portfolio", name: "Portfolio" },
] as const;

export const APP_MIME = "application/x-obedos-app";
export const PROJECT_MIME = "application/x-obedos-project";

const now = () => Date.now();

function dir(id: string, name: string, parent: string | null): VNode {
  return {
    id,
    parent,
    name,
    kind: "dir",
    mime: "inode/directory",
    size: 0,
    created: now(),
    modified: now(),
  };
}
function textFile(
  id: string,
  name: string,
  parent: string,
  text: string,
  mime = "text/plain",
): VNode {
  return {
    id,
    parent,
    name,
    kind: "file",
    mime,
    size: text.length,
    created: now(),
    modified: now(),
    text,
  };
}
function shortcut(id: string, name: string, app: string): VNode {
  return {
    id,
    parent: "desktop",
    name,
    kind: "file",
    mime: APP_MIME,
    size: 0,
    created: now(),
    modified: now(),
    meta: { app },
  };
}

export function seedTree(): Tree {
  const nodes: VNode[] = [dir(ROOT, "", null), ...HOME_DIRS.map((d) => dir(d.id, d.name, ROOT))];
  nodes.push(
    textFile(
      "welcome",
      "Bienvenue.md",
      "documents",
      "# Bienvenue sur ObedOS\n\nCe bureau fonctionne entierement dans ton navigateur.\n\n- Ouvre **Fichiers** pour parcourir ce disque virtuel.\n- Ouvre **Terminal** et tape `help`.\n- Les projets d'Obed sont dans le dossier **Portfolio**.\n- Tout ce que tu ecris ici reste sur ton appareil.\n\nBonne exploration.\n",
      "text/markdown",
    ),
    textFile(
      "hello",
      "hello.js",
      "documents",
      "// Ouvre ce fichier dans l'editeur de code, puis clique sur Executer.\nconst noms = ['Lome', 'Accra', 'Cotonou'];\nfor (const n of noms) console.log('Bonjour ' + n);\nconsole.log('2 + 2 =', 2 + 2);\n",
      "text/javascript",
    ),
    textFile(
      "todo",
      "Idees.txt",
      "documents",
      "Idees de projets\n- Un site pour le quartier\n- Une app de suivi de depenses\n",
      "text/plain",
    ),
    shortcut("sc-about", "A propos.app", "about"),
    shortcut("sc-projects", "Projets.app", "projects"),
    shortcut("sc-cv", "CV.app", "cv"),
    shortcut("sc-terminal", "Terminal.app", "terminal"),
  );
  return Object.fromEntries(nodes.map((n) => [n.id, n]));
}

export const vfsStore = createStore<Tree>("os.vfs.v1", seedTree());

// ---- pure helpers -------------------------------------------------------------------------

export const childrenOf = (tree: Tree, parent: string) =>
  Object.values(tree)
    .filter((n) => n.parent === parent && !n.trashed)
    .sort((a, b) =>
      a.kind === b.kind
        ? a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: "base" })
        : a.kind === "dir"
          ? -1
          : 1,
    );

export const trashedNodes = (tree: Tree) =>
  Object.values(tree)
    .filter((n) => n.trashed)
    .sort((a, b) => (b.trashed?.at ?? 0) - (a.trashed?.at ?? 0));

export function pathOf(tree: Tree, id: string): string {
  const parts: string[] = [];
  let cursor: VNode | undefined = tree[id];
  let guard = 0;
  while (cursor && cursor.id !== ROOT && guard++ < 64) {
    parts.unshift(cursor.name);
    cursor = cursor.parent ? tree[cursor.parent] : undefined;
  }
  return `/${parts.join("/")}`;
}

/** Resolves "~", ".", ".." and absolute or relative paths. Returns null when nothing matches. */
export function resolvePath(tree: Tree, cwd: string, input: string): VNode | null {
  let current: VNode | undefined =
    input.startsWith("/") || input.startsWith("~") ? tree[ROOT] : tree[cwd];
  const parts = input.replace(/^~/, "").split("/").filter(Boolean);
  for (const part of parts) {
    if (!current) return null;
    if (part === ".") continue;
    if (part === "..") {
      current = current.parent ? tree[current.parent] : current;
      continue;
    }
    current = childrenOf(tree, current.id).find((n) => n.name.toLowerCase() === part.toLowerCase());
  }
  return current ?? null;
}

export function uniqueName(tree: Tree, parent: string, wanted: string): string {
  const taken = new Set(
    Object.values(tree)
      .filter((n) => n.parent === parent && !n.trashed)
      .map((n) => n.name.toLowerCase()),
  );
  if (!taken.has(wanted.toLowerCase())) return wanted;
  const dot = wanted.lastIndexOf(".");
  const base = dot > 0 ? wanted.slice(0, dot) : wanted;
  const ext = dot > 0 ? wanted.slice(dot) : "";
  for (let i = 2; i < 1000; i++) {
    const candidate = `${base} (${i})${ext}`;
    if (!taken.has(candidate.toLowerCase())) return candidate;
  }
  return `${base}-${uid()}${ext}`;
}

export function isInside(tree: Tree, id: string, ancestor: string): boolean {
  let cursor: VNode | undefined = tree[id];
  let guard = 0;
  while (cursor && guard++ < 64) {
    if (cursor.id === ancestor) return true;
    cursor = cursor.parent ? tree[cursor.parent] : undefined;
  }
  return false;
}

const EXT_MIME: Record<string, string> = {
  txt: "text/plain",
  md: "text/markdown",
  js: "text/javascript",
  ts: "text/typescript",
  json: "application/json",
  html: "text/html",
  css: "text/css",
  csv: "text/csv",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  gif: "image/gif",
  svg: "image/svg+xml",
  avif: "image/avif",
  mp3: "audio/mpeg",
  wav: "audio/wav",
  ogg: "audio/ogg",
  m4a: "audio/mp4",
  weba: "audio/webm",
  mp4: "video/mp4",
  webm: "video/webm",
  mov: "video/quicktime",
  pdf: "application/pdf",
};

export const extOf = (name: string) =>
  name.includes(".") ? (name.split(".").pop() ?? "").toLowerCase() : "";
export const mimeFor = (name: string, fallback = "application/octet-stream") =>
  EXT_MIME[extOf(name)] ?? fallback;

export type FileKind =
  | "folder"
  | "text"
  | "markdown"
  | "code"
  | "image"
  | "audio"
  | "video"
  | "pdf"
  | "app"
  | "project"
  | "other";
export function kindOf(node: VNode): FileKind {
  if (node.kind === "dir") return "folder";
  if (node.mime === APP_MIME) return "app";
  if (node.mime === PROJECT_MIME) return "project";
  if (node.mime.startsWith("image/")) return "image";
  if (node.mime.startsWith("audio/")) return "audio";
  if (node.mime.startsWith("video/")) return "video";
  if (node.mime === "application/pdf") return "pdf";
  if (node.mime === "text/markdown") return "markdown";
  if (
    ["text/javascript", "text/typescript", "text/html", "text/css", "application/json"].includes(
      node.mime,
    )
  )
    return "code";
  if (node.mime.startsWith("text/")) return "text";
  return "other";
}

export const formatSize = (bytes: number) =>
  bytes < 1024
    ? `${bytes} B`
    : bytes < 1024 ** 2
      ? `${(bytes / 1024).toFixed(1)} KB`
      : `${(bytes / 1024 ** 2).toFixed(1)} MB`;

// ---- actions ------------------------------------------------------------------------------

function add(node: VNode) {
  vfsStore.set((t) => ({ ...t, [node.id]: node }));
  return node;
}

export const vfs = {
  mkdir(parent: string, name: string) {
    const t = vfsStore.get();
    return add(dir(uid(), uniqueName(t, parent, name || "Dossier"), parent));
  },
  writeText(parent: string, name: string, text: string, mime?: string) {
    const t = vfsStore.get();
    const existing = childrenOf(t, parent).find((n) => n.name === name && n.kind === "file");
    if (existing) {
      vfs.setText(existing.id, text);
      return existing;
    }
    return add({
      ...textFile(
        uid(),
        uniqueName(t, parent, name),
        parent,
        text,
        mime ?? mimeFor(name, "text/plain"),
      ),
    });
  },
  setText(id: string, text: string) {
    vfsStore.set((t) => {
      const n = t[id];
      return n ? { ...t, [id]: { ...n, text, size: text.length, modified: now() } } : t;
    });
  },
  async writeBlob(parent: string, name: string, blob: Blob, mime?: string) {
    const t = vfsStore.get();
    const id = uid();
    await blobs.put(id, blob);
    return add({
      id,
      parent,
      name: uniqueName(t, parent, name),
      kind: "file",
      mime: mime || blob.type || mimeFor(name),
      size: blob.size,
      created: now(),
      modified: now(),
      blob: true,
    });
  },
  async importFile(parent: string, file: File) {
    const isText =
      file.type.startsWith("text/") ||
      ["md", "js", "ts", "json", "html", "css", "csv", "txt"].includes(extOf(file.name));
    if (isText && file.size < 1_000_000)
      return vfs.writeText(
        parent,
        file.name,
        await file.text(),
        file.type || mimeFor(file.name, "text/plain"),
      );
    return vfs.writeBlob(parent, file.name, file, file.type || mimeFor(file.name));
  },
  rename(id: string, name: string) {
    vfsStore.set((t) => {
      const n = t[id];
      const clean = name.trim().replace(/[\\/]/g, "-");
      if (!n || !clean || n.parent === null) return t;
      return {
        ...t,
        [id]: {
          ...n,
          name: clean === n.name ? clean : uniqueName(t, n.parent, clean),
          modified: now(),
        },
      };
    });
  },
  move(id: string, parent: string) {
    vfsStore.set((t) => {
      const n = t[id];
      const target = t[parent];
      if (!n || !target || target.kind !== "dir" || isInside(t, parent, id) || n.parent === parent)
        return t;
      return { ...t, [id]: { ...n, parent, name: uniqueName(t, parent, n.name), modified: now() } };
    });
  },
  async copy(id: string, parent: string) {
    const t = vfsStore.get();
    const n = t[id];
    if (!n) return;
    if (n.kind === "dir") {
      const copy = vfs.mkdir(parent, n.name);
      for (const child of childrenOf(t, id)) await vfs.copy(child.id, copy.id);
      return;
    }
    const nextId = uid();
    if (n.blob) {
      const blob = await blobs.get(n.id);
      if (blob) await blobs.put(nextId, blob);
    }
    add({
      ...n,
      id: nextId,
      parent,
      name: uniqueName(vfsStore.get(), parent, n.name),
      created: now(),
      modified: now(),
      trashed: undefined,
    });
  },
  setMeta(id: string, meta: Record<string, string | number>) {
    vfsStore.set((t) => {
      const n = t[id];
      return n ? { ...t, [id]: { ...n, meta: { ...n.meta, ...meta } } } : t;
    });
  },
  trash(id: string) {
    vfsStore.set((t) => {
      const n = t[id];
      if (!n || n.parent === null || HOME_DIRS.some((d) => d.id === id)) return t;
      return { ...t, [id]: { ...n, trashed: { from: n.parent, at: now() } } };
    });
  },
  restore(id: string) {
    vfsStore.set((t) => {
      const n = t[id];
      if (!n?.trashed) return t;
      const home = t[n.trashed.from] && !t[n.trashed.from]?.trashed ? n.trashed.from : "documents";
      return {
        ...t,
        [id]: { ...n, parent: home, name: uniqueName(t, home, n.name), trashed: undefined },
      };
    });
  },
  /** Deletes for good, with everything inside a folder. */
  remove(id: string) {
    const t = vfsStore.get();
    const doomed = Object.values(t).filter((n) => isInside(t, n.id, id));
    doomed.forEach((n) => n.blob && void blobs.delete(n.id).catch(() => undefined));
    const ids = new Set(doomed.map((n) => n.id));
    vfsStore.set((tree) =>
      Object.fromEntries(Object.entries(tree).filter(([key]) => !ids.has(key))),
    );
  },
  emptyTrash() {
    trashedNodes(vfsStore.get()).forEach((n) => vfs.remove(n.id));
  },
  async reset() {
    await blobs.clear().catch(() => undefined);
    vfsStore.set(seedTree());
  },
  usage() {
    return Object.values(vfsStore.get()).reduce((sum, n) => sum + n.size, 0);
  },
  async readBlob(id: string): Promise<Blob | undefined> {
    const n = vfsStore.get()[id];
    if (!n) return undefined;
    if (n.blob) return blobs.get(id);
    return new Blob([n.text ?? ""], { type: n.mime });
  },
};

/** Object URL for a stored file; revoked when the component goes away. */
export function useBlobUrl(node: VNode | undefined): string | null {
  const [url, setUrl] = useState<string | null>(null);
  const id = node?.id;
  const blob = node?.blob;
  const text = node?.text;
  useEffect(() => {
    if (!id) return setUrl(null);
    let revoked: string | null = null;
    let cancelled = false;
    void vfs.readBlob(id).then((b) => {
      if (!b || cancelled) return;
      revoked = URL.createObjectURL(b);
      setUrl(revoked);
    });
    return () => {
      cancelled = true;
      if (revoked) URL.revokeObjectURL(revoked);
    };
  }, [id, blob, text]);
  return url;
}

/** Adds the portfolio's projects to /Portfolio so they can be browsed like files. */
export function seedPortfolio(projects: { id: string; title: string; description: string }[]) {
  const t = vfsStore.get();
  const folderId = "portfolio-projects";
  const additions: VNode[] = [];
  if (!t[folderId]) additions.push(dir(folderId, "Projets", "portfolio"));
  for (const p of projects) {
    const id = `proj-${p.id}`;
    if (!t[id])
      additions.push({
        id,
        parent: folderId,
        name: `${p.title.replace(/[\\/]/g, "-")}.project`,
        kind: "file",
        mime: PROJECT_MIME,
        size: p.description.length,
        created: now(),
        modified: now(),
        text: p.description,
        meta: { projectId: p.id },
      });
  }
  if (!t["portfolio-cv"])
    additions.push({
      id: "portfolio-cv",
      parent: "portfolio",
      name: "CV.pdf",
      kind: "file",
      mime: "application/pdf",
      size: 0,
      created: now(),
      modified: now(),
      meta: { app: "cv" },
    });
  if (additions.length)
    vfsStore.set((tree) => ({ ...tree, ...Object.fromEntries(additions.map((n) => [n.id, n])) }));
}
export const NODE_DND = "application/x-obedos-node";
