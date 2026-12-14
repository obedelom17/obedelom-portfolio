import { useEffect, useRef, useState } from "react";
import { blobs } from "@/lib/idb";
import { useSettings } from "@/lib/settings";

/** Wallpapers that are drawn each frame on a canvas. */
type Painter = (
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  state: Record<string, unknown>,
) => void;

const waves: Painter = (ctx, w, h, t) => {
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, "#0b1d3a");
  bg.addColorStop(1, "#0d4b57");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  const colors = [
    "rgba(56,189,248,0.22)",
    "rgba(52,211,153,0.2)",
    "rgba(129,140,248,0.2)",
    "rgba(244,114,182,0.14)",
  ];
  colors.forEach((color, i) => {
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let x = 0; x <= w; x += 8) {
      const y =
        h * (0.45 + i * 0.11) +
        Math.sin(x * 0.0035 + t * 0.0004 * (i + 1) + i) * 46 +
        Math.sin(x * 0.009 - t * 0.0006) * 18;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  });
};

type Star = { x: number; y: number; z: number };
const stars: Painter = (ctx, w, h, t, state) => {
  const list = (state["stars"] ??= Array.from({ length: 260 }, () => ({
    x: Math.random() * 2 - 1,
    y: Math.random() * 2 - 1,
    z: Math.random(),
  }))) as Star[];
  ctx.fillStyle = "rgba(5,8,20,0.35)";
  ctx.fillRect(0, 0, w, h);
  const bg = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.max(w, h) / 1.2);
  bg.addColorStop(0, "rgba(60,40,140,0.35)");
  bg.addColorStop(1, "rgba(5,8,20,0)");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  for (const s of list) {
    s.z -= 0.0035;
    if (s.z <= 0.02) Object.assign(s, { x: Math.random() * 2 - 1, y: Math.random() * 2 - 1, z: 1 });
    const px = w / 2 + (s.x / s.z) * (w / 4);
    const py = h / 2 + (s.y / s.z) * (h / 4);
    const size = (1 - s.z) * 2.4 + 0.3;
    ctx.fillStyle = `rgba(255,255,255,${Math.min(1, (1 - s.z) * 1.3)})`;
    ctx.fillRect(px, py, size, size);
  }
  void t;
};

const matrix: Painter = (ctx, w, h, _t, state) => {
  const size = 16;
  const cols = Math.ceil(w / size);
  const drops =
    (state["drops"] as number[] | undefined)?.length === cols
      ? (state["drops"] as number[])
      : ((state["drops"] = Array.from({ length: cols }, () => Math.random() * -50)) as number[]);
  ctx.fillStyle = "rgba(0,12,6,0.12)";
  ctx.fillRect(0, 0, w, h);
  ctx.font = `${size}px monospace`;
  drops.forEach((y, i) => {
    const ch = String.fromCharCode(0x30a0 + Math.floor(Math.random() * 90));
    ctx.fillStyle = Math.random() > 0.96 ? "#d1fae5" : "#10b981";
    ctx.fillText(ch, i * size, y * size);
    drops[i] = y * size > h && Math.random() > 0.975 ? 0 : y + 0.5;
  });
};

const PAINTERS: Record<string, Painter> = { waves, stars, matrix };

function CanvasWallpaper({ kind, animate }: { kind: string; animate: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const paint = PAINTERS[kind];
    if (!canvas || !paint) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const state: Record<string, unknown> = {};
    let raf = 0;
    let last = 0;
    const fit = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.25);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.scale(dpr, dpr);
      if (kind === "matrix") ctx.clearRect(0, 0, canvas.width, canvas.height);
    };
    fit();
    window.addEventListener("resize", fit);
    const frame = (time: number) => {
      raf = requestAnimationFrame(frame);
      if (document.hidden || time - last < (kind === "matrix" ? 50 : 24)) return;
      last = time;
      paint(ctx, window.innerWidth, window.innerHeight, time, state);
    };
    if (animate) raf = requestAnimationFrame(frame);
    else paint(ctx, window.innerWidth, window.innerHeight, 0, state);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", fit);
    };
  }, [kind, animate]);
  return <canvas ref={ref} className="absolute inset-0 h-full w-full" />;
}

function CustomImage({ id }: { id: string }) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    let u: string | null = null;
    let gone = false;
    void blobs.get(id).then((b) => {
      if (!b || gone) return;
      u = URL.createObjectURL(b);
      setUrl(u);
    });
    return () => {
      gone = true;
      if (u) URL.revokeObjectURL(u);
    };
  }, [id]);
  return url ? (
    <img src={url} alt="" className="absolute inset-0 h-full w-full object-cover" />
  ) : null;
}

const blob = (cls: string, delay: string, animate: boolean) => (
  <span
    aria-hidden
    className={`absolute rounded-full blur-3xl ${animate ? "animate-drift" : ""} ${cls}`}
    style={{ animationDelay: delay }}
  />
);

export const isLightWallpaper = (id: string) => id === "paper";

/** The desktop background. `preview` draws a small static version for pickers. */
export function Wallpaper({ id, preview = false }: { id: string; preview?: boolean }) {
  const settings = useSettings();
  const animate = !preview && settings.motion === "full";
  return (
    <div
      className={`${preview ? "absolute" : "fixed"} inset-0 overflow-hidden bg-black`}
      aria-hidden
    >
      {id === "aurora" && (
        <>
          <div className="absolute inset-0" style={{ background: "oklch(0.18 0.04 200)" }} />
          {blob("-left-[10%] top-[5%] h-[55%] w-[45%] bg-emerald-500/60", "0s", animate)}
          {blob("right-[-5%] top-[25%] h-[55%] w-[40%] bg-violet-500/50", "-6s", animate)}
          {blob("bottom-[-10%] left-[25%] h-[50%] w-[45%] bg-sky-500/45", "-12s", animate)}
        </>
      )}
      {id === "mesh" && (
        <>
          <div
            className="absolute inset-0"
            style={{ background: "linear-gradient(135deg,#1e1b4b,#312e81 40%,#831843)" }}
          />
          {blob("left-[5%] top-[10%] h-[50%] w-[40%] bg-fuchsia-500/50", "0s", animate)}
          {blob("right-[5%] bottom-[5%] h-[55%] w-[45%] bg-orange-400/45", "-9s", animate)}
          {blob("left-[35%] top-[35%] h-[40%] w-[30%] bg-cyan-400/35", "-4s", animate)}
        </>
      )}
      {id === "forest" && (
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(90% 70% at 12% 8%, oklch(0.46 0.12 150 / 0.9), transparent 60%), radial-gradient(80% 60% at 92% 92%, oklch(0.38 0.1 165 / 0.85), transparent 58%), oklch(0.2 0.045 155)",
          }}
        />
      )}
      {id === "sunset" && (
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(180deg,#1e1b4b 0%,#7c3aed 28%,#f472b6 55%,#fb923c 78%,#fde68a 100%)",
          }}
        />
      )}
      {id === "paper" && (
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(70% 60% at 85% 10%, oklch(0.88 0.08 140 / 0.7), transparent 60%), radial-gradient(60% 50% at 8% 95%, oklch(0.9 0.06 100 / 0.8), transparent 60%), oklch(0.955 0.014 105)",
          }}
        />
      )}
      {PAINTERS[id] && <CanvasWallpaper kind={id} animate={animate} />}
      {id.startsWith("custom:") && <CustomImage id={id.slice(7)} />}
    </div>
  );
}
