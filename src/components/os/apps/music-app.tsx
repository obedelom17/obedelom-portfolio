import { motion } from "motion/react";
import { Pause, Play, SkipBack, SkipForward, Upload, Volume2 } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Slider } from "@/components/ui/slider";
import { useT } from "@/lib/i18n-os";
import {
  GEN_TRACKS,
  getAnalyser,
  getAudio,
  nowPlaying,
  playFile,
  playGen,
  setVolume,
  stopAll,
  togglePlay,
} from "@/lib/music";
import { useWin } from "@/lib/os";
import { setSetting, useSettings } from "@/lib/settings";
import { childrenOf, kindOf, vfs, vfsStore } from "@/lib/vfs";

type Item = {
  key: string;
  title: string;
  gen?: (typeof GEN_TRACKS)[number]["id"];
  nodeId?: string;
};

function Visualizer({ playing, colors }: { playing: boolean; colors: [string, string] }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    let raf = 0;
    const draw = () => {
      raf = requestAnimationFrame(draw);
      const w = (canvas.width = canvas.clientWidth);
      const h = (canvas.height = canvas.clientHeight);
      ctx.clearRect(0, 0, w, h);
      const an = getAnalyser();
      const bars = 48;
      const data = new Uint8Array(an?.frequencyBinCount ?? 64);
      an?.getByteFrequencyData(data);
      const grad = ctx.createLinearGradient(0, h, 0, 0);
      grad.addColorStop(0, colors[0]);
      grad.addColorStop(1, colors[1]);
      ctx.fillStyle = grad;
      for (let i = 0; i < bars; i++) {
        const v = playing
          ? (data[Math.floor((i / bars) * data.length * 0.8)] ?? 0) / 255
          : 0.04 + Math.abs(Math.sin(Date.now() / 900 + i)) * 0.03;
        const bh = Math.max(3, v * h * 0.95);
        const bw = w / bars - 3;
        ctx.beginPath();
        ctx.roundRect(i * (w / bars) + 1.5, h - bh, bw, bh, 3);
        ctx.fill();
      }
    };
    draw();
    return () => cancelAnimationFrame(raf);
  }, [playing, colors]);
  return <canvas ref={ref} className="h-28 w-full" aria-hidden />;
}

export function MusicApp() {
  const t = useT();
  const win = useWin();
  const s = useSettings();
  const tree = vfsStore.use();
  const np = nowPlaying.use();
  const input = useRef<HTMLInputElement>(null);
  const [position, setPosition] = useState({ cur: 0, dur: 0 });

  const items = useMemo<Item[]>(() => {
    const files = Object.values(tree)
      .filter((n) => !n.trashed && kindOf(n) === "audio")
      .map((n) => ({ key: n.id, title: n.name, nodeId: n.id }));
    return [...GEN_TRACKS.map((g) => ({ key: g.id, title: t(g.fr, g.en), gen: g.id })), ...files];
  }, [tree, t]);
  const index = items.findIndex((i) => i.key === np.id);
  const current = items[index];
  const colors = (GEN_TRACKS.find((g) => g.id === np.id)?.color ?? ["#a78bfa", "#38bdf8"]) as [
    string,
    string,
  ];

  const play = async (item: Item) => {
    if (item.gen) return playGen(item.gen, item.title);
    const blob = item.nodeId ? await vfs.readBlob(item.nodeId) : undefined;
    if (blob) {
      try {
        await playFile(item.key, item.title, blob, () => step(1, item.key));
      } catch {
        /* playback refused: format not supported */
      }
    }
  };
  const step = (dir: 1 | -1, from?: string) => {
    const i = items.findIndex((x) => x.key === (from ?? np.id));
    const next = items[(i + dir + items.length) % items.length];
    if (next) void play(next);
  };

  useEffect(() => setVolume(s.volume / 100), [s.volume]);
  useEffect(() => {
    const id = win.props.nodeId;
    const node = id ? vfsStore.get()[id] : undefined;
    if (node) void play({ key: node.id, title: node.name, nodeId: node.id });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [win.props.nodeId]);
  useEffect(() => () => stopAll(), []);
  useEffect(() => {
    const id = window.setInterval(() => {
      const a = getAudio();
      if (nowPlaying.get().kind === "file" && a)
        setPosition({ cur: a.currentTime, dur: Number.isFinite(a.duration) ? a.duration : 0 });
      else setPosition({ cur: 0, dur: 0 });
    }, 500);
    return () => window.clearInterval(id);
  }, []);
  const fmt = (n: number) => `${Math.floor(n / 60)}:${String(Math.floor(n % 60)).padStart(2, "0")}`;

  return (
    <div className="flex h-full flex-col @2xl:flex-row">
      <input
        ref={input}
        type="file"
        accept="audio/*"
        multiple
        hidden
        onChange={(e) =>
          e.target.files &&
          void Promise.all(Array.from(e.target.files).map((f) => vfs.importFile("music", f)))
        }
      />
      <aside className="flex max-h-56 shrink-0 flex-col border-b border-border bg-card/50 @2xl:max-h-none @2xl:w-64 @2xl:border-b-0 @2xl:border-r">
        <div className="flex items-center justify-between p-3">
          <p className="text-sm font-semibold">{t("Morceaux", "Tracks")}</p>
          <button
            type="button"
            onClick={() => input.current?.click()}
            className="flex items-center gap-1.5 rounded-lg bg-secondary px-2.5 py-1.5 text-xs font-semibold hover:bg-foreground/15"
          >
            <Upload className="h-3.5 w-3.5" />
            {t("Ajouter", "Add")}
          </button>
        </div>
        <ul className="min-h-0 flex-1 overflow-auto px-2 pb-2">
          {items.map((it) => (
            <li key={it.key}>
              <button
                type="button"
                onClick={() => void play(it)}
                className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm transition-colors ${it.key === np.id ? "bg-primary/20 font-semibold text-primary" : "hover:bg-foreground/5"}`}
              >
                {it.key === np.id && np.playing ? (
                  <span className="flex h-3 items-end gap-0.5">
                    {[0, 1, 2].map((b) => (
                      <motion.span
                        key={b}
                        className="w-0.5 rounded bg-primary"
                        animate={{ height: ["30%", "100%", "50%"] }}
                        transition={{
                          repeat: Infinity,
                          duration: 0.8,
                          delay: b * 0.15,
                          repeatType: "mirror",
                        }}
                        style={{ height: "60%" }}
                      />
                    ))}
                  </span>
                ) : (
                  <Play className="h-3 w-3 opacity-50" />
                )}
                <span className="truncate">{it.title}</span>
              </button>
            </li>
          ))}
          {childrenOf(tree, "music").length === 0 && (
            <li className="px-3 py-2 text-xs text-muted-foreground">
              {t(
                "Ajoute des fichiers audio pour les ecouter ici.",
                "Add audio files to play them here.",
              )}
            </li>
          )}
        </ul>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col items-center justify-center gap-4 p-6">
        <motion.div
          animate={{ rotate: np.playing ? 360 : 0 }}
          transition={{ repeat: np.playing ? Infinity : 0, duration: 14, ease: "linear" }}
          style={{
            background: `conic-gradient(from 0deg, ${colors[0]}, ${colors[1]}, ${colors[0]})`,
          }}
          className="flex h-36 w-36 items-center justify-center rounded-full shadow-lift"
        >
          <span className="h-10 w-10 rounded-full bg-background" />
        </motion.div>
        <div className="text-center">
          <p className="text-xl font-bold">
            {current?.title ?? t("Choisis un morceau", "Pick a track")}
          </p>
          <p className="text-sm text-muted-foreground">
            {np.kind === "gen"
              ? t("Synthetise en direct dans ton navigateur", "Synthesized live in your browser")
              : np.kind === "file"
                ? t("Fichier audio", "Audio file")
                : "ObedOS Music"}
          </p>
        </div>
        <Visualizer playing={np.playing} colors={colors} />
        {np.kind === "file" && position.dur > 0 && (
          <div className="flex w-full max-w-sm items-center gap-2 text-xs tabular-nums">
            <span>{fmt(position.cur)}</span>
            <Slider
              min={0}
              max={Math.floor(position.dur)}
              value={[Math.floor(position.cur)]}
              onValueChange={([v]) => {
                const a = getAudio();
                if (a) a.currentTime = v ?? 0;
              }}
              aria-label="Seek"
            />
            <span>{fmt(position.dur)}</span>
          </div>
        )}
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => step(-1)}
            aria-label="Previous"
            className="rounded-full p-3 hover:bg-foreground/10"
          >
            <SkipBack className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => (np.kind ? togglePlay() : items[0] && void play(items[0]))}
            aria-label={np.playing ? "Pause" : "Play"}
            className="flex h-14 w-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-glow transition-transform hover:scale-105"
          >
            {np.playing ? <Pause className="h-6 w-6" /> : <Play className="ml-0.5 h-6 w-6" />}
          </button>
          <button
            type="button"
            onClick={() => step(1)}
            aria-label="Next"
            className="rounded-full p-3 hover:bg-foreground/10"
          >
            <SkipForward className="h-5 w-5" />
          </button>
        </div>
        <div className="flex w-full max-w-xs items-center gap-3">
          <Volume2 className="h-4 w-4 text-muted-foreground" />
          <Slider
            min={0}
            max={100}
            value={[s.volume]}
            onValueChange={([v]) => setSetting("volume", v ?? 0)}
            aria-label="Volume"
          />
        </div>
      </div>
    </div>
  );
}
