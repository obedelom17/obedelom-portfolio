import { AnimatePresence, motion } from "motion/react";
import {
  ChevronLeft,
  ChevronRight,
  Image as ImageIcon,
  MonitorUp,
  Play,
  Pause,
  RotateCw,
  Trash2,
  Upload,
  ZoomIn,
  ZoomOut,
  X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { usePortfolio } from "@/hooks/use-portfolio";
import { useApp } from "@/lib/app-context";
import { blobs } from "@/lib/idb";
import { useT } from "@/lib/i18n-os";
import { useWin } from "@/lib/os";
import { setSetting } from "@/lib/settings";
import { uid } from "@/lib/store";
import { kindOf, useBlobUrl, vfs, vfsStore, type VNode } from "@/lib/vfs";

type Photo = { key: string; name: string; src?: string; node?: VNode };

function Thumb({ photo }: { photo: Photo }) {
  const url = useBlobUrl(photo.node);
  return (
    <img
      src={photo.src ?? url ?? undefined}
      alt={photo.name}
      loading="lazy"
      className="aspect-square w-full object-cover"
    />
  );
}

export function PhotosApp() {
  const t = useT();
  const { tr } = useApp();
  const win = useWin();
  const tree = vfsStore.use();
  const { projects, certifications } = usePortfolio();
  const [album, setAlbum] = useState<"library" | "portfolio">("library");
  const [open, setOpen] = useState<number | null>(null);
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [slideshow, setSlideshow] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  const library = useMemo<Photo[]>(
    () =>
      Object.values(tree)
        .filter((n) => !n.trashed && kindOf(n) === "image")
        .map((n) => ({ key: n.id, name: n.name, node: n })),
    [tree],
  );
  const portfolio = useMemo<Photo[]>(
    () => [
      ...projects.flatMap((p) =>
        p.images.map((src, i) => ({ key: `${p.id}-${i}`, name: `${p.title} ${i + 1}`, src })),
      ),
      ...certifications
        .filter((c) => c.image)
        .map((c) => ({ key: c.id, name: tr(c.title), src: c.image })),
    ],
    [projects, certifications, tr],
  );
  const photos = album === "library" ? library : portfolio;
  const current = open !== null ? photos[open] : undefined;
  const currentUrl = useBlobUrl(current?.node);

  useEffect(() => {
    const id = win.props.nodeId;
    if (!id) return;
    const i = library.findIndex((p) => p.key === id);
    if (i >= 0) {
      setAlbum("library");
      setOpen(i);
    }
  }, [win.props.nodeId, library.length]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    setZoom(1);
    setRotation(0);
  }, [open]);
  useEffect(() => {
    if (!slideshow || open === null) return;
    const id = window.setInterval(
      () => setOpen((o) => (o === null ? o : (o + 1) % Math.max(1, photos.length))),
      3000,
    );
    return () => window.clearInterval(id);
  }, [slideshow, open, photos.length]);

  const move = (d: number) =>
    setOpen((o) => (o === null ? o : (o + d + photos.length) % photos.length));
  const toWallpaper = async () => {
    const source = current?.node
      ? await vfs.readBlob(current.node.id)
      : current?.src
        ? await (await fetch(current.src)).blob()
        : undefined;
    if (!source) return;
    const id = uid();
    await blobs.put(id, source);
    setSetting("wallpaper", `custom:${id}`);
  };

  return (
    <div className="flex h-full">
      <input
        ref={input}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(e) =>
          e.target.files &&
          void Promise.all(Array.from(e.target.files).map((f) => vfs.importFile("pictures", f)))
        }
      />
      <aside className="hidden w-44 shrink-0 flex-col gap-1 border-r border-border bg-card/50 p-2 @lg:flex">
        {(
          [
            ["library", t("Phototheque", "Library"), library.length],
            ["portfolio", "Portfolio", portfolio.length],
          ] as const
        ).map(([id, label, n]) => (
          <button
            key={id}
            type="button"
            onClick={() => {
              setAlbum(id);
              setOpen(null);
            }}
            className={`flex items-center justify-between rounded-lg px-3 py-2 text-sm ${album === id ? "bg-primary text-primary-foreground" : "hover:bg-foreground/10"}`}
          >
            <span>{label}</span>
            <span className="text-xs opacity-70">{n}</span>
          </button>
        ))}
        <button
          type="button"
          onClick={() => input.current?.click()}
          className="mt-2 flex items-center justify-center gap-2 rounded-lg bg-secondary px-3 py-2 text-sm font-semibold hover:bg-foreground/15"
        >
          <Upload className="h-4 w-4" />
          {t("Importer", "Import")}
        </button>
      </aside>
      <div className="relative min-w-0 flex-1 overflow-auto p-3">
        <div className="mb-3 flex gap-2 @lg:hidden">
          {(["library", "portfolio"] as const).map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                setAlbum(id);
                setOpen(null);
              }}
              className={`rounded-full px-3 py-1 text-xs font-semibold ${album === id ? "bg-primary text-primary-foreground" : "bg-secondary"}`}
            >
              {id === "library" ? t("Phototheque", "Library") : "Portfolio"}
            </button>
          ))}
          <button
            type="button"
            onClick={() => input.current?.click()}
            className="ml-auto rounded-full bg-secondary px-3 py-1 text-xs font-semibold"
          >
            {t("Importer", "Import")}
          </button>
        </div>
        {photos.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center gap-3 text-center text-sm text-muted-foreground">
            <ImageIcon className="h-12 w-12" />
            {t(
              "Aucune photo. Importe des images ou prends une photo avec Camera.",
              "No photos. Import images or take one with Camera.",
            )}
          </div>
        ) : (
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(120px,1fr))] gap-1.5">
            {photos.map((p, i) => (
              <motion.li
                key={p.key}
                layout
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: Math.min(i * 0.015, 0.3) }}
              >
                <button
                  type="button"
                  onClick={() => setOpen(i)}
                  className="block w-full overflow-hidden rounded-lg bg-checker transition-transform hover:scale-[1.03]"
                >
                  <Thumb photo={p} />
                </button>
              </motion.li>
            ))}
          </ul>
        )}
        <AnimatePresence>
          {current && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 z-10 flex flex-col bg-black/90 text-white"
            >
              <div className="flex items-center justify-between gap-2 p-3">
                <p className="truncate text-sm font-semibold">{current.name}</p>
                <div className="flex items-center gap-1">
                  {[
                    [ZoomOut, () => setZoom((z) => Math.max(0.25, z - 0.25)), "Zoom out"],
                    [ZoomIn, () => setZoom((z) => Math.min(5, z + 0.25)), "Zoom in"],
                    [RotateCw, () => setRotation((r) => r + 90), "Rotate"],
                    [slideshow ? Pause : Play, () => setSlideshow(!slideshow), "Slideshow"],
                    [
                      MonitorUp,
                      () => void toWallpaper(),
                      t("Definir comme fond d'ecran", "Set as wallpaper"),
                    ],
                  ].map(([I, fn, label]) => {
                    const Ic = I as typeof ZoomIn;
                    return (
                      <button
                        key={String(label)}
                        type="button"
                        onClick={fn as () => void}
                        aria-label={String(label)}
                        className="rounded-lg p-2 hover:bg-white/15"
                      >
                        <Ic className="h-4 w-4" />
                      </button>
                    );
                  })}
                  {current.node && (
                    <button
                      type="button"
                      onClick={() => {
                        vfs.trash(current.node!.id);
                        setOpen(null);
                      }}
                      aria-label={t("Supprimer", "Delete")}
                      className="rounded-lg p-2 hover:bg-red-500/40"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setOpen(null);
                      setSlideshow(false);
                    }}
                    aria-label={t("Fermer", "Close")}
                    className="rounded-lg p-2 hover:bg-white/15"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
              <div
                className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden"
                onWheel={(e) => setZoom((z) => Math.min(5, Math.max(0.25, z - e.deltaY / 500)))}
              >
                <button
                  type="button"
                  onClick={() => move(-1)}
                  aria-label="Previous"
                  className="absolute left-3 z-10 rounded-full bg-black/50 p-2 hover:bg-black/70"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <motion.img
                  key={current.key}
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: zoom, rotate: rotation }}
                  transition={{ type: "spring", stiffness: 260, damping: 28 }}
                  src={current.src ?? currentUrl ?? undefined}
                  alt={current.name}
                  draggable={false}
                  className="max-h-full max-w-full object-contain"
                />
                <button
                  type="button"
                  onClick={() => move(1)}
                  aria-label="Next"
                  className="absolute right-3 z-10 rounded-full bg-black/50 p-2 hover:bg-black/70"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
