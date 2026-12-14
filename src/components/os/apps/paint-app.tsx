import {
  Circle,
  Download,
  Eraser,
  FolderOpen,
  Minus,
  PaintBucket,
  Pencil,
  Redo2,
  Save,
  Square,
  Trash2,
  Undo2,
} from "lucide-react";
import { useEffect, useRef, useState, type PointerEvent as RPointerEvent } from "react";
import { Slider } from "@/components/ui/slider";
import { useT } from "@/lib/i18n-os";
import { useSystem } from "@/lib/system";
import { vfs } from "@/lib/vfs";

type Tool = "pencil" | "eraser" | "line" | "rect" | "ellipse" | "fill";
const W = 1000;
const H = 640;
const SWATCHES = [
  "#000000",
  "#ffffff",
  "#ef4444",
  "#f97316",
  "#facc15",
  "#22c55e",
  "#06b6d4",
  "#3b82f6",
  "#8b5cf6",
  "#ec4899",
  "#78350f",
  "#64748b",
];

function floodFill(ctx: CanvasRenderingContext2D, sx: number, sy: number, hex: string) {
  const img = ctx.getImageData(0, 0, W, H);
  const d = img.data;
  const idx = (x: number, y: number) => (y * W + x) * 4;
  const start = idx(sx, sy);
  const target = [d[start]!, d[start + 1]!, d[start + 2]!, d[start + 3]!];
  const fill = [
    parseInt(hex.slice(1, 3), 16),
    parseInt(hex.slice(3, 5), 16),
    parseInt(hex.slice(5, 7), 16),
    255,
  ];
  if (target.every((v, i) => v === fill[i])) return;
  const match = (i: number) =>
    Math.abs(d[i]! - target[0]!) +
      Math.abs(d[i + 1]! - target[1]!) +
      Math.abs(d[i + 2]! - target[2]!) +
      Math.abs(d[i + 3]! - target[3]!) <
    40;
  const stack = [[sx, sy]] as [number, number][];
  while (stack.length) {
    const [x, y] = stack.pop()!;
    let left = x;
    while (left >= 0 && match(idx(left, y))) left--;
    left++;
    let up = false;
    let down = false;
    for (let cx = left; cx < W && match(idx(cx, y)); cx++) {
      const i = idx(cx, y);
      d[i] = fill[0]!;
      d[i + 1] = fill[1]!;
      d[i + 2] = fill[2]!;
      d[i + 3] = 255;
      if (y > 0) {
        const m = match(idx(cx, y - 1));
        if (m && !up) stack.push([cx, y - 1]);
        up = m;
      }
      if (y < H - 1) {
        const m = match(idx(cx, y + 1));
        if (m && !down) stack.push([cx, y + 1]);
        down = m;
      }
    }
  }
  ctx.putImageData(img, 0, 0);
}

export function PaintApp() {
  const t = useT();
  const sys = useSystem();
  const canvas = useRef<HTMLCanvasElement>(null);
  const [tool, setTool] = useState<Tool>("pencil");
  const [color, setColor] = useState("#111827");
  const [size, setSize] = useState(6);
  const [filled, setFilled] = useState(false);
  const undo = useRef<ImageData[]>([]);
  const redo = useRef<ImageData[]>([]);
  const [, force] = useState(0);
  const drag = useRef<{ x: number; y: number; snap: ImageData } | null>(null);
  const input = useRef<HTMLInputElement>(null);

  const ctx = () => canvas.current?.getContext("2d", { willReadFrequently: true }) ?? null;
  useEffect(() => {
    const c = ctx();
    if (!c) return;
    c.fillStyle = "#ffffff";
    c.fillRect(0, 0, W, H);
  }, []);

  const push = () => {
    const c = ctx();
    if (!c) return;
    undo.current = [...undo.current.slice(-29), c.getImageData(0, 0, W, H)];
    redo.current = [];
    force((n) => n + 1);
  };
  const restore = (from: ImageData[], to: ImageData[]) => {
    const c = ctx();
    const snap = from.pop();
    if (!c || !snap) return;
    to.push(c.getImageData(0, 0, W, H));
    c.putImageData(snap, 0, 0);
    force((n) => n + 1);
  };
  const point = (e: RPointerEvent) => {
    const r = canvas.current!.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H };
  };

  const down = (e: RPointerEvent<HTMLCanvasElement>) => {
    const c = ctx();
    if (!c) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const p = point(e);
    push();
    if (tool === "fill")
      return floodFill(c, Math.floor(p.x), Math.floor(p.y), color.length === 7 ? color : "#000000");
    drag.current = { ...p, snap: c.getImageData(0, 0, W, H) };
    c.lineCap = "round";
    c.lineJoin = "round";
    c.lineWidth = tool === "eraser" ? size * 3 : size;
    c.strokeStyle = tool === "eraser" ? "#ffffff" : color;
    c.fillStyle = color;
    if (tool === "pencil" || tool === "eraser") {
      c.beginPath();
      c.moveTo(p.x, p.y);
      c.lineTo(p.x + 0.01, p.y);
      c.stroke();
    }
  };
  const move = (e: RPointerEvent<HTMLCanvasElement>) => {
    const c = ctx();
    const d = drag.current;
    if (!c || !d) return;
    const p = point(e);
    if (tool === "pencil" || tool === "eraser") {
      c.lineTo(p.x, p.y);
      c.stroke();
      return;
    }
    c.putImageData(d.snap, 0, 0);
    c.beginPath();
    if (tool === "line") {
      c.moveTo(d.x, d.y);
      c.lineTo(p.x, p.y);
    } else if (tool === "rect") c.rect(d.x, d.y, p.x - d.x, p.y - d.y);
    else
      c.ellipse(
        (d.x + p.x) / 2,
        (d.y + p.y) / 2,
        Math.abs(p.x - d.x) / 2,
        Math.abs(p.y - d.y) / 2,
        0,
        0,
        Math.PI * 2,
      );
    if (filled && tool !== "line") c.fill();
    c.stroke();
  };
  const up = () => {
    drag.current = null;
  };

  const clear = () => {
    const c = ctx();
    if (!c) return;
    push();
    c.fillStyle = "#ffffff";
    c.fillRect(0, 0, W, H);
  };
  const save = () =>
    canvas.current?.toBlob((blob) => {
      if (!blob) return;
      void vfs
        .writeBlob(
          "pictures",
          `Dessin ${new Date().toLocaleTimeString().replace(/:/g, "-")}.png`,
          blob,
          "image/png",
        )
        .then(() =>
          sys.notify({
            title: t("Dessin enregistre dans Images", "Drawing saved to Pictures"),
            app: "paint",
          }),
        );
    });
  const download = () => {
    const a = document.createElement("a");
    a.href = canvas.current?.toDataURL("image/png") ?? "";
    a.download = "dessin.png";
    a.click();
  };
  const openImage = (file: File) => {
    const img = new Image();
    img.onload = () => {
      const c = ctx();
      if (!c) return;
      push();
      c.fillStyle = "#fff";
      c.fillRect(0, 0, W, H);
      const scale = Math.min(W / img.width, H / img.height, 1);
      c.drawImage(img, 0, 0, img.width * scale, img.height * scale);
      URL.revokeObjectURL(img.src);
    };
    img.src = URL.createObjectURL(file);
  };

  const tools: [Tool, typeof Pencil, string][] = [
    ["pencil", Pencil, t("Crayon", "Pencil")],
    ["eraser", Eraser, t("Gomme", "Eraser")],
    ["line", Minus, t("Ligne", "Line")],
    ["rect", Square, t("Rectangle", "Rectangle")],
    ["ellipse", Circle, t("Ellipse", "Ellipse")],
    ["fill", PaintBucket, t("Remplir", "Fill")],
  ];
  const btn =
    "flex h-9 w-9 items-center justify-center rounded-lg transition-colors hover:bg-foreground/10 disabled:opacity-30";

  return (
    <div className="flex h-full flex-col">
      <input
        ref={input}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => e.target.files?.[0] && openImage(e.target.files[0])}
      />
      <div className="flex flex-wrap items-center gap-1 border-b border-border bg-card/60 p-1.5">
        {tools.map(([id, Icon, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTool(id)}
            aria-pressed={tool === id}
            aria-label={label}
            title={label}
            className={`${btn} ${tool === id ? "bg-primary text-primary-foreground hover:bg-primary" : ""}`}
          >
            <Icon className="h-4 w-4" />
          </button>
        ))}
        <button
          type="button"
          onClick={() => setFilled(!filled)}
          aria-pressed={filled}
          className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold ${filled ? "bg-primary text-primary-foreground" : "bg-secondary"}`}
        >
          {t("Plein", "Filled")}
        </button>
        <span className="mx-1 h-6 w-px bg-border" />
        <button
          type="button"
          disabled={!undo.current.length}
          onClick={() => restore(undo.current, redo.current)}
          className={btn}
          aria-label={t("Annuler", "Undo")}
        >
          <Undo2 className="h-4 w-4" />
        </button>
        <button
          type="button"
          disabled={!redo.current.length}
          onClick={() => restore(redo.current, undo.current)}
          className={btn}
          aria-label={t("Retablir", "Redo")}
        >
          <Redo2 className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={clear}
          className={btn}
          aria-label={t("Effacer tout", "Clear")}
        >
          <Trash2 className="h-4 w-4" />
        </button>
        <span className="mx-1 h-6 w-px bg-border" />
        <button
          type="button"
          onClick={() => input.current?.click()}
          className={btn}
          aria-label={t("Ouvrir une image", "Open image")}
        >
          <FolderOpen className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={save}
          className={btn}
          aria-label={t("Enregistrer dans Images", "Save to Pictures")}
        >
          <Save className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={download}
          className={btn}
          aria-label={t("Telecharger", "Download")}
        >
          <Download className="h-4 w-4" />
        </button>
        <div className="ml-auto flex w-36 items-center gap-2">
          <span className="text-xs tabular-nums">{size}px</span>
          <Slider
            min={1}
            max={48}
            value={[size]}
            onValueChange={([v]) => setSize(v ?? 6)}
            aria-label="Brush size"
          />
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-1.5 border-b border-border bg-card/40 px-2 py-1.5">
        {SWATCHES.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setColor(c)}
            aria-label={c}
            aria-pressed={color === c}
            style={{ background: c }}
            className={`h-6 w-6 rounded-full border border-border ring-offset-2 ring-offset-card transition-transform hover:scale-110 ${color === c ? "ring-2 ring-foreground" : ""}`}
          />
        ))}
        <input
          type="color"
          value={color}
          onChange={(e) => setColor(e.target.value)}
          aria-label={t("Couleur personnalisee", "Custom colour")}
          className="h-7 w-9 cursor-pointer rounded border border-border bg-transparent"
        />
      </div>
      <div className="flex min-h-0 flex-1 items-center justify-center overflow-auto bg-checker p-3">
        <canvas
          ref={canvas}
          width={W}
          height={H}
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={up}
          className="max-h-full max-w-full touch-none cursor-crosshair rounded-md bg-white shadow-lift"
          style={{ aspectRatio: `${W} / ${H}` }}
        />
      </div>
    </div>
  );
}
