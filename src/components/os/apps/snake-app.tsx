import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Pause, Play } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { beep } from "@/lib/beep";
import { useT } from "@/lib/i18n-os";
import { useIsActive } from "@/lib/os";
import { scoresStore } from "@/lib/os-data";

const N = 20;
type P = { x: number; y: number };

export function SnakeApp() {
  const t = useT();
  const active = useIsActive();
  const canvas = useRef<HTMLCanvasElement>(null);
  const state = useRef({
    snake: [{ x: 10, y: 10 }] as P[],
    dir: { x: 1, y: 0 },
    next: { x: 1, y: 0 },
    food: { x: 15, y: 10 },
    score: 0,
    alive: true,
  });
  const [score, setScore] = useState(0);
  const [paused, setPaused] = useState(true);
  const [over, setOver] = useState(false);
  const best = scoresStore.use()["snake"] ?? 0;
  const touch = useRef<{ x: number; y: number } | null>(null);

  const draw = useCallback(() => {
    const c = canvas.current;
    const ctx = c?.getContext("2d");
    if (!c || !ctx) return;
    const size = c.width / N;
    const s = state.current;
    ctx.fillStyle = "#0b1410";
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.fillStyle = "rgba(255,255,255,0.035)";
    for (let i = 0; i < N; i++)
      for (let j = 0; j < N; j++)
        if ((i + j) % 2 === 0) ctx.fillRect(i * size, j * size, size, size);
    ctx.fillStyle = "#f43f5e";
    ctx.beginPath();
    ctx.arc((s.food.x + 0.5) * size, (s.food.y + 0.5) * size, size * 0.36, 0, Math.PI * 2);
    ctx.fill();
    s.snake.forEach((p, i) => {
      ctx.fillStyle =
        i === 0 ? "#86efac" : `hsl(${150 - Math.min(i, 30)}, 70%, ${48 - Math.min(i, 20) * 0.6}%)`;
      ctx.beginPath();
      ctx.roundRect(p.x * size + 1, p.y * size + 1, size - 2, size - 2, 5);
      ctx.fill();
    });
  }, []);

  const reset = useCallback(() => {
    state.current = {
      snake: [{ x: 10, y: 10 }],
      dir: { x: 1, y: 0 },
      next: { x: 1, y: 0 },
      food: { x: 15, y: 10 },
      score: 0,
      alive: true,
    };
    setScore(0);
    setOver(false);
    setPaused(false);
    draw();
  }, [draw]);

  const turn = useCallback((x: number, y: number) => {
    const s = state.current;
    if (s.dir.x === -x && s.dir.y === -y) return;
    s.next = { x, y };
    setPaused(false);
  }, []);

  useEffect(() => draw(), [draw]);
  useEffect(() => {
    if (!active) return;
    const keys: Record<string, [number, number]> = {
      ArrowUp: [0, -1],
      ArrowDown: [0, 1],
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
      w: [0, -1],
      s: [0, 1],
      a: [-1, 0],
      d: [1, 0],
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === " ") {
        e.preventDefault();
        return setPaused((p) => !p);
      }
      const k = keys[e.key];
      if (k) {
        e.preventDefault();
        turn(k[0], k[1]);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active, turn]);

  useEffect(() => {
    if (paused || over) return;
    const id = window.setInterval(
      () => {
        const s = state.current;
        if (!s.alive) return;
        s.dir = s.next;
        const head = { x: (s.snake[0]!.x + s.dir.x + N) % N, y: (s.snake[0]!.y + s.dir.y + N) % N };
        if (s.snake.some((p) => p.x === head.x && p.y === head.y)) {
          s.alive = false;
          setOver(true);
          beep(140, 0.4, 0.25, "sawtooth");
          if (s.score > (scoresStore.get()["snake"] ?? 0))
            scoresStore.set((all) => ({ ...all, snake: s.score }));
          return;
        }
        s.snake.unshift(head);
        if (head.x === s.food.x && head.y === s.food.y) {
          s.score += 10;
          setScore(s.score);
          beep(660 + s.score, 0.08, 0.15, "square");
          do s.food = { x: Math.floor(Math.random() * N), y: Math.floor(Math.random() * N) };
          while (s.snake.some((p) => p.x === s.food.x && p.y === s.food.y));
        } else s.snake.pop();
        draw();
      },
      Math.max(60, 130 - state.current.score / 2),
    );
    return () => window.clearInterval(id);
  }, [paused, over, draw, score]);

  const pad = (Icon: typeof ArrowUp, x: number, y: number, label: string) => (
    <button
      type="button"
      aria-label={label}
      onClick={() => turn(x, y)}
      className="flex h-11 w-11 items-center justify-center rounded-xl bg-secondary active:bg-primary active:text-primary-foreground"
    >
      <Icon className="h-5 w-5" />
    </button>
  );

  return (
    <div className="flex h-full flex-col items-center gap-3 p-3">
      <div className="flex w-full max-w-sm items-center justify-between text-sm">
        <span className="font-bold tabular-nums">
          {t("Score", "Score")}: {score}
        </span>
        <button
          type="button"
          onClick={() => (over ? reset() : setPaused(!paused))}
          aria-label="Pause"
          className="rounded-full bg-primary p-2 text-primary-foreground"
        >
          {paused || over ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
        </button>
        <span className="text-muted-foreground tabular-nums">
          {t("Record", "Best")}: {best}
        </span>
      </div>
      <div
        className="relative w-full max-w-sm"
        onPointerDown={(e) => (touch.current = { x: e.clientX, y: e.clientY })}
        onPointerUp={(e) => {
          const s = touch.current;
          touch.current = null;
          if (!s) return;
          const dx = e.clientX - s.x,
            dy = e.clientY - s.y;
          if (Math.max(Math.abs(dx), Math.abs(dy)) < 20) return;
          if (Math.abs(dx) > Math.abs(dy)) turn(dx > 0 ? 1 : -1, 0);
          else turn(0, dy > 0 ? 1 : -1);
        }}
      >
        <canvas
          ref={canvas}
          width={400}
          height={400}
          className="aspect-square w-full touch-none rounded-2xl border border-border"
        />
        {(paused || over) && (
          <button
            type="button"
            onClick={over ? reset : () => setPaused(false)}
            className="absolute inset-0 flex flex-col items-center justify-center gap-2 rounded-2xl bg-black/60 text-white backdrop-blur-sm"
          >
            <span className="text-2xl font-black">
              {over ? t("Perdu !", "Game over") : t("Pret ?", "Ready?")}
            </span>
            <span className="text-sm">
              {over
                ? t("Touche pour rejouer", "Tap to play again")
                : t("Touche ou fleches pour commencer", "Tap or use arrows to start")}
            </span>
          </button>
        )}
      </div>
      <div className="grid grid-cols-3 gap-1.5 @sm:hidden">
        {[
          <span key="a" />,
          pad(ArrowUp, 0, -1, "Up"),
          <span key="b" />,
          pad(ArrowLeft, -1, 0, "Left"),
          pad(ArrowDown, 0, 1, "Down"),
          pad(ArrowRight, 1, 0, "Right"),
        ]}
      </div>
    </div>
  );
}
