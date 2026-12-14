import { Mic, Square, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useT } from "@/lib/i18n-os";
import { useSystem } from "@/lib/system";
import { childrenOf, useBlobUrl, vfs, vfsStore, type VNode } from "@/lib/vfs";

function Recording({ node }: { node: VNode }) {
  const t = useT();
  const url = useBlobUrl(node);
  return (
    <li className="rounded-2xl border border-border bg-card p-3">
      <div className="mb-2 flex items-center justify-between">
        <p className="truncate text-sm font-semibold">{node.name}</p>
        <button
          type="button"
          onClick={() => vfs.trash(node.id)}
          aria-label={t("Supprimer", "Delete")}
          className="rounded p-1 hover:text-destructive"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>
      {url && <audio controls src={url} className="h-9 w-full" />}
    </li>
  );
}

export function RecorderApp() {
  const t = useT();
  const sys = useSystem();
  const tree = vfsStore.use();
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [error, setError] = useState("");
  const [levels, setLevels] = useState<number[]>(Array.from({ length: 24 }, () => 0));
  const recorder = useRef<MediaRecorder | null>(null);
  const chunks = useRef<Blob[]>([]);
  const stream = useRef<MediaStream | null>(null);
  const raf = useRef(0);

  const items = childrenOf(tree, "music").filter((n) => n.name.startsWith("Enregistrement"));

  useEffect(() => {
    if (!recording) return;
    const id = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [recording]);
  useEffect(
    () => () => {
      cancelAnimationFrame(raf.current);
      stream.current?.getTracks().forEach((x) => x.stop());
    },
    [],
  );

  const start = async () => {
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.current = s;
      const audioCtx = new AudioContext();
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 64;
      audioCtx.createMediaStreamSource(s).connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);
      const tick = () => {
        analyser.getByteFrequencyData(data);
        setLevels(Array.from({ length: 24 }, (_, i) => (data[i] ?? 0) / 255));
        raf.current = requestAnimationFrame(tick);
      };
      tick();
      const rec = new MediaRecorder(s);
      chunks.current = [];
      rec.ondataavailable = (e) => e.data.size && chunks.current.push(e.data);
      rec.onstop = () => {
        cancelAnimationFrame(raf.current);
        void audioCtx.close();
        s.getTracks().forEach((x) => x.stop());
        const blob = new Blob(chunks.current, { type: rec.mimeType || "audio/webm" });
        void vfs
          .writeBlob(
            "music",
            `Enregistrement ${new Date().toLocaleString().replace(/[/:]/g, "-")}.webm`,
            blob,
            blob.type,
          )
          .then(() =>
            sys.notify({
              title: t("Enregistrement sauvegarde", "Recording saved"),
              app: "recorder",
            }),
          );
        setLevels(Array.from({ length: 24 }, () => 0));
      };
      rec.start();
      recorder.current = rec;
      setSeconds(0);
      setRecording(true);
      setError("");
    } catch {
      setError(
        t(
          "Microphone inaccessible. Autorise-le dans le navigateur.",
          "Microphone unavailable. Allow it in the browser.",
        ),
      );
    }
  };
  const stop = () => {
    recorder.current?.stop();
    setRecording(false);
  };

  return (
    <div className="flex h-full flex-col">
      <div className="flex flex-col items-center gap-4 border-b border-border bg-card/50 p-6">
        <div className="flex h-16 items-end gap-1" aria-hidden>
          {levels.map((l, i) => (
            <span
              key={i}
              style={{ height: `${Math.max(6, l * 100)}%` }}
              className={`w-1.5 rounded-full transition-[height] duration-75 ${recording ? "bg-destructive" : "bg-muted-foreground/40"}`}
            />
          ))}
        </div>
        <p className="text-4xl font-extralight tabular-nums">
          {String(Math.floor(seconds / 60)).padStart(2, "0")}:
          {String(seconds % 60).padStart(2, "0")}
        </p>
        <button
          type="button"
          onClick={recording ? stop : () => void start()}
          aria-label={recording ? t("Arreter", "Stop") : t("Enregistrer", "Record")}
          className={`flex h-16 w-16 items-center justify-center rounded-full text-white shadow-lg transition-transform hover:scale-105 ${recording ? "bg-destructive" : "bg-red-600"}`}
          style={recording ? { animation: "pulse-ring 1.2s infinite" } : undefined}
        >
          {recording ? <Square className="h-6 w-6" /> : <Mic className="h-7 w-7" />}
        </button>
        {error && <p className="text-center text-xs text-destructive">{error}</p>}
      </div>
      <ul className="min-h-0 flex-1 space-y-2 overflow-auto p-3">
        {items.length === 0 && (
          <li className="mt-8 text-center text-sm text-muted-foreground">
            {t("Aucun enregistrement.", "No recordings.")}
          </li>
        )}
        {items.map((n) => (
          <Recording key={n.id} node={n} />
        ))}
      </ul>
    </div>
  );
}
