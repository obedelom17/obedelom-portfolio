import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ChevronsDown,
  Pause,
  Play,
  RotateCw,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { beep } from "@/lib/beep";
import { useT } from "@/lib/i18n-os";
import { useIsActive } from "@/lib/os";
import { scoresStore } from "@/lib/os-data";

const COLS = 10;
const ROWS = 20;
const SHAPES: Record<string, { cells: number[][]; color: string }> = {
  I: { cells: [[1, 1, 1, 1]], color: "#22d3ee" },
  O: {
    cells: [
      [1, 1],
      [1, 1],
    ],
    color: "#facc15",
  },
  T: {
    cells: [
      [0, 1, 0],
      [1, 1, 1],
    ],
    color: "#a78bfa",
  },
  S: {
    cells: [
      [0, 1, 1],
      [1, 1, 0],
    ],
    color: "#4ade80",
  },
  Z: {
    cells: [
      [1, 1, 0],
      [0, 1, 1],
    ],
    color: "#f87171",
  },
  J: {
    cells: [
      [1, 0, 0],
      [1, 1, 1],
    ],
    color: "#60a5fa",
  },
  L: {
    cells: [
      [0, 0, 1],
      [1, 1, 1],
    ],
    color: "#fb923c",
  },
};
const KEYS = Object.keys(SHAPES);
type Piece = { cells: number[][]; color: string; x: number; y: number };
const rotate = (m: number[][]) => m[0]!.map((_, c) => m.map((row) => row[c]!).reverse());
const spawn = (key: string): Piece => ({
  ...SHAPES[key]!,
  cells: SHAPES[key]!.cells.map((r) => [...r]),
  x: Math.floor((COLS - SHAPES[key]!.cells[0]!.length) / 2),
  y: 0,
});
const randomKey = () => KEYS[Math.floor(Math.random() * KEYS.length)]!;

export function TetrisApp() {
  const t = useT();
  const active = useIsActive();
  const canvas = useRef<HTMLCanvasElement>(null);
  const preview = useRef<HTMLCanvasElement>(null);
  const game = useRef({
    board: Array.from({ length: ROWS }, () => Array<string>(COLS).fill("")),
    piece: spawn(randomKey()),
    next: randomKey(),
    score: 0,
    lines: 0,
    over: false,
  });
  const [stats, setStats] = useState({ score: 0, lines: 0 });
  const [paused, setPaused] = useState(true);
  const [over, setOver] = useState(false);
  const best = scoresStore.use()["tetris"] ?? 0;
  const level = Math.floor(stats.lines / 10) + 1;

  const fits = (p: Piece, dx = 0, dy = 0, cells = p.cells) =>
    cells.every((row, r) =>
      row.every(
        (v, c) =>
          !v ||
          (p.x + c + dx >= 0 &&
            p.x + c + dx < COLS &&
            p.y + r + dy < ROWS &&
            (p.y + r + dy < 0 || !game.current.board[p.y + r + dy]![p.x + c + dx])),
      ),
    );

  const draw = useCallback(() => {
    const c = canvas.current;
    const ctx = c?.getContext("2d");
    if (!c || !ctx) return;
    const s = c.width / COLS;
    const g = game.current;
    ctx.fillStyle = "#0b0f1a";
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.strokeStyle = "rgba(255,255,255,0.04)";
    for (let i = 1; i < COLS; i++) {
      ctx.beginPath();
      ctx.moveTo(i * s, 0);
      ctx.lineTo(i * s, c.height);
      ctx.stroke();
    }
    for (let i = 1; i < ROWS; i++) {
      ctx.beginPath();
      ctx.moveTo(0, i * s);
      ctx.lineTo(c.width, i * s);
      ctx.stroke();
    }
    const block = (x: number, y: number, color: string, alpha = 1) => {
      ctx.globalAlpha = alpha;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.roundRect(x * s + 1, y * s + 1, s - 2, s - 2, 4);
      ctx.fill();
      ctx.globalAlpha = 1;
    };
    g.board.forEach((row, r) => row.forEach((color, cc) => color && block(cc, r, color)));
    let ghost = 0;
    while (fits(g.piece, 0, ghost + 1)) ghost++;
    g.piece.cells.forEach((row, r) =>
      row.forEach(
        (v, cc) => v && block(g.piece.x + cc, g.piece.y + r + ghost, g.piece.color, 0.22),
      ),
    );
    g.piece.cells.forEach((row, r) =>
      row.forEach((v, cc) => v && block(g.piece.x + cc, g.piece.y + r, g.piece.color)),
    );
    const pc = preview.current;
    const pctx = pc?.getContext("2d");
    if (pc && pctx) {
      pctx.clearRect(0, 0, pc.width, pc.height);
      const n = SHAPES[g.next]!;
      const ps = 18;
      pctx.fillStyle = n.color;
      n.cells.forEach((row, r) =>
        row.forEach((v, cc) => v && pctx.fillRect(10 + cc * ps, 10 + r * ps, ps - 2, ps - 2)),
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const lock = useCallback(() => {
    const g = game.current;
    g.piece.cells.forEach((row, r) =>
      row.forEach(
        (v, c) =>
          v && g.piece.y + r >= 0 && (g.board[g.piece.y + r]![g.piece.x + c] = g.piece.color),
      ),
    );
    const kept = g.board.filter((row) => row.some((x) => !x));
    const cleared = ROWS - kept.length;
    g.board = [...Array.from({ length: cleared }, () => Array<string>(COLS).fill("")), ...kept];
    if (cleared) {
      g.lines += cleared;
      g.score += [0, 100, 300, 500, 800][cleared]! * (Math.floor(g.lines / 10) + 1);
      beep(520 + cleared * 120, 0.15, 0.2, "square");
    }
    g.piece = spawn(g.next);
    g.next = randomKey();
    if (!fits(g.piece)) {
      g.over = true;
      setOver(true);
      beep(120, 0.5, 0.25, "sawtooth");
      if (g.score > (scoresStore.get()["tetris"] ?? 0))
        scoresStore.set((all) => ({ ...all, tetris: g.score }));
    }
    setStats({ score: g.score, lines: g.lines });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const act = useCallback(
    (action: "left" | "right" | "down" | "rotate" | "drop") => {
      const g = game.current;
      if (g.over) return;
      setPaused(false);
      const p = g.piece;
      if (action === "left" && fits(p, -1)) p.x--;
      else if (action === "right" && fits(p, 1)) p.x++;
      else if (action === "down") {
        if (fits(p, 0, 1)) p.y++;
        else lock();
      } else if (action === "rotate") {
        const rotated = rotate(p.cells);
        for (const kick of [0, -1, 1, -2, 2])
          if (fits(p, kick, 0, rotated)) {
            p.cells = rotated;
            p.x += kick;
            break;
          }
      } else if (action === "drop") {
        while (fits(p, 0, 1)) {
          p.y++;
          g.score += 2;
        }
        lock();
      }
      draw();
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [draw, lock],
  );

  const reset = () => {
    game.current = {
      board: Array.from({ length: ROWS }, () => Array<string>(COLS).fill("")),
      piece: spawn(randomKey()),
      next: randomKey(),
      score: 0,
      lines: 0,
      over: false,
    };
    setStats({ score: 0, lines: 0 });
    setOver(false);
    setPaused(false);
    draw();
  };

  useEffect(() => draw(), [draw]);
  useEffect(() => {
    if (paused || over) return;
    const id = window.setInterval(() => act("down"), Math.max(90, 750 - (level - 1) * 65));
    return () => window.clearInterval(id);
  }, [paused, over, level, act]);
  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => {
      const map: Record<string, Parameters<typeof act>[0] | "pause"> = {
        ArrowLeft: "left",
        ArrowRight: "right",
        ArrowDown: "down",
        ArrowUp: "rotate",
        " ": "drop",
        p: "pause",
        a: "left",
        d: "right",
        s: "down",
        w: "rotate",
      };
      const a = map[e.key];
      if (!a) return;
      e.preventDefault();
      if (a === "pause") setPaused((x) => !x);
      else act(a);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active, act]);

  const btn = (Icon: typeof ArrowLeft, a: Parameters<typeof act>[0], label: string) => (
    <button
      type="button"
      aria-label={label}
      onClick={() => act(a)}
      className="flex h-11 w-11 items-center justify-center rounded-xl bg-secondary active:bg-primary active:text-primary-foreground"
    >
      <Icon className="h-5 w-5" />
    </button>
  );

  return (
    <div className="flex h-full items-center justify-center gap-4 overflow-auto p-3">
      <div
        className="relative h-full max-h-[34rem] min-h-0"
        style={{ aspectRatio: `${COLS} / ${ROWS}` }}
      >
        <canvas
          ref={canvas}
          width={300}
          height={600}
          className="h-full w-full rounded-xl border border-border"
        />
        {(paused || over) && (
          <button
            type="button"
            onClick={over ? reset : () => setPaused(false)}
            className="absolute inset-0 flex flex-col items-center justify-center gap-2 rounded-xl bg-black/65 text-white backdrop-blur-sm"
          >
            <span className="text-2xl font-black">
              {over ? t("Termine !", "Game over") : "Tetris"}
            </span>
            <span className="text-sm">
              {over
                ? t("Touche pour rejouer", "Tap to play again")
                : t("Touche pour jouer", "Tap to play")}
            </span>
          </button>
        )}
      </div>
      <div className="flex w-32 shrink-0 flex-col gap-3">
        <div className="rounded-xl bg-card p-2">
          <p className="label-mono text-muted-foreground">{t("Suivante", "Next")}</p>
          <canvas ref={preview} width={80} height={56} className="mx-auto" />
        </div>
        {[
          [t("Score", "Score"), stats.score],
          [t("Lignes", "Lines"), stats.lines],
          [t("Niveau", "Level"), level],
          [t("Record", "Best"), best],
        ].map(([l, v]) => (
          <div key={String(l)} className="rounded-xl bg-card px-3 py-1.5">
            <p className="label-mono text-muted-foreground">{l}</p>
            <p className="font-bold tabular-nums">{v}</p>
          </div>
        ))}
        <button
          type="button"
          onClick={() => (over ? reset() : setPaused(!paused))}
          className="flex items-center justify-center gap-1.5 rounded-xl bg-primary py-2 text-sm font-semibold text-primary-foreground"
        >
          {paused || over ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
          {paused || over ? t("Jouer", "Play") : "Pause"}
        </button>
        <div className="grid grid-cols-3 gap-1">
          {btn(ArrowLeft, "left", "Left")}
          {btn(RotateCw, "rotate", "Rotate")}
          {btn(ArrowRight, "right", "Right")}
          {btn(ArrowDown, "down", "Down")}
          {btn(ChevronsDown, "drop", "Drop")}
        </div>
      </div>
    </div>
  );
}
