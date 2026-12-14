import { FolderOpen, Film } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { usePortfolio } from "@/hooks/use-portfolio";
import { useT } from "@/lib/i18n-os";
import { useWin } from "@/lib/os";
import { useSettings } from "@/lib/settings";
import { kindOf, useBlobUrl, vfs, vfsStore } from "@/lib/vfs";

type Source = {
  key: string;
  title: string;
  src?: string;
  nodeId?: string;
  poster?: string | undefined;
};

export function MediaApp() {
  const t = useT();
  const win = useWin();
  const s = useSettings();
  const { projects } = usePortfolio();
  const tree = vfsStore.use();
  const input = useRef<HTMLInputElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [selected, setSelected] = useState<string | null>(win.props.nodeId ?? null);

  const sources = useMemo<Source[]>(() => {
    const files = Object.values(tree)
      .filter((n) => !n.trashed && kindOf(n) === "video")
      .map((n) => ({ key: n.id, title: n.name, nodeId: n.id }));
    const shown = projects.flatMap((p) =>
      p.videos.map((v, i) => ({
        key: `${p.id}-${i}`,
        title: `${p.title} - demo`,
        src: v,
        poster: new URL(v, "http://x").searchParams.get("poster") ?? undefined,
      })),
    );
    return [...files, ...shown];
  }, [tree, projects]);
  useEffect(() => {
    if (win.props.nodeId) setSelected(win.props.nodeId);
  }, [win.props.nodeId]);
  useEffect(() => {
    if (!selected && sources[0]) setSelected(sources[0].key);
  }, [selected, sources]);

  const current = sources.find((x) => x.key === selected);
  const blobUrl = useBlobUrl(current?.nodeId ? tree[current.nodeId] : undefined);
  const src = current?.src ?? blobUrl ?? undefined;
  useEffect(() => {
    if (video.current) video.current.volume = s.volume / 100;
  }, [s.volume, src]);

  return (
    <div className="flex h-full flex-col @2xl:flex-row">
      <input
        ref={input}
        type="file"
        accept="video/*"
        multiple
        hidden
        onChange={(e) =>
          e.target.files &&
          void Promise.all(Array.from(e.target.files).map((f) => vfs.importFile("videos", f)))
        }
      />
      <div className="flex min-h-0 min-w-0 flex-1 items-center justify-center bg-black">
        {src ? (
          <video
            ref={video}
            key={src}
            src={src}
            poster={current?.poster}
            controls
            autoPlay
            playsInline
            className="max-h-full max-w-full"
          />
        ) : (
          <div className="p-8 text-center text-white/70">
            <Film className="mx-auto mb-3 h-12 w-12" />
            <p className="text-sm">
              {t(
                "Ouvre une video depuis ton ordinateur ou depuis Fichiers.",
                "Open a video from your computer or from Files.",
              )}
            </p>
          </div>
        )}
      </div>
      <aside className="flex max-h-48 shrink-0 flex-col border-t border-border bg-card/60 @2xl:max-h-none @2xl:w-60 @2xl:border-l @2xl:border-t-0">
        <div className="flex items-center justify-between p-3">
          <p className="text-sm font-semibold">{t("Videos", "Videos")}</p>
          <button
            type="button"
            onClick={() => input.current?.click()}
            className="flex items-center gap-1.5 rounded-lg bg-secondary px-2.5 py-1.5 text-xs font-semibold hover:bg-foreground/15"
          >
            <FolderOpen className="h-3.5 w-3.5" />
            {t("Ouvrir", "Open")}
          </button>
        </div>
        <ul className="min-h-0 flex-1 overflow-auto px-2 pb-2">
          {sources.length === 0 && (
            <li className="px-3 py-2 text-xs text-muted-foreground">
              {t("Aucune video.", "No videos.")}
            </li>
          )}
          {sources.map((x) => (
            <li key={x.key}>
              <button
                type="button"
                onClick={() => setSelected(x.key)}
                className={`w-full truncate rounded-lg px-3 py-2 text-left text-sm ${x.key === selected ? "bg-primary/20 font-semibold text-primary" : "hover:bg-foreground/5"}`}
              >
                {x.title}
              </button>
            </li>
          ))}
        </ul>
      </aside>
    </div>
  );
}
