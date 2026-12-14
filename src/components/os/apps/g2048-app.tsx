import { motion } from "motion/react";
import { RotateCcw } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useT } from "@/lib/i18n-os";
import { addTile, emptyBoard, hasMoves, move, type Board, type Direction } from "@/lib/games";
import { useIsActive } from "@/lib/os";
import { scoresStore } from "@/lib/os-data";

const COLORS: Record<number, string> = {
  0: "bg-secondary/60",
  2: "bg-amber-100 text-amber-900",
  4: "bg-amber-200 text-amber-900",
  8: "bg-orange-300 text-white",
  16: "bg-orange-400 text-white",
  32: "bg-orange-500 text-white",
  64: "bg-red-500 text-white",
  128: "bg-yellow-400 text-white",
  256: "bg-yellow-500 text-white",
  512: "bg-yellow-600 text-white",
  1024: "bg-emerald-500 text-white",
  2048: "bg-emerald-600 text-white",
};
const fresh = () => addTile(addTile(emptyBoard()));

export function G2048App() {
  const t = useT();
  const active = useIsActive();
  const [board, setBoard] = useState<Board>(fresh);
  const [score, setScore] = useState(0);
  const [over, setOver] = useState(false);
  const best = scoresStore.use()["2048"] ?? 0;
  const touch = useRef<{ x: number; y: number } | null>(null);
  const won = board.flat().some((v) => v >= 2048);

  const play = useCallback((dir: Direction) => {
    setBoard((b) => {
      const r = move(b, dir);
      if (!r.moved) return b;
      const next = addTile(r.board);
      setScore((s) => {
        const total = s + r.score;
        if (total > (scoresStore.get()["2048"] ?? 0))
          scoresStore.set((all) => ({ ...all, "2048": total }));
        return total;
      });
      if (!hasMoves(next)) setOver(true);
      return next;
    });
  }, []);
  useEffect(() => {
    if (!active) return;
    const keys: Record<string, Direction> = {
      ArrowLeft: "left",
      ArrowRight: "right",
      ArrowUp: "up",
      ArrowDown: "down",
      a: "left",
      d: "right",
      w: "up",
      s: "down",
    };
    const onKey = (e: KeyboardEvent) => {
      const d = keys[e.key];
      if (d && !(e.target instanceof HTMLInputElement)) {
        e.preventDefault();
        play(d);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active, play]);

  const restart = () => {
    setBoard(fresh());
    setScore(0);
    setOver(false);
  };

  return (
    <div className="flex h-full flex-col items-center gap-4 p-4">
      <div className="flex w-full max-w-sm items-center justify-between">
        <p className="font-display text-4xl font-black text-amber-500">2048</p>
        <div className="flex gap-2 text-center">
          {[
            [t("Score", "Score"), score],
            [t("Record", "Best"), best],
          ].map(([l, v]) => (
            <div key={String(l)} className="rounded-xl bg-secondary px-4 py-1.5">
              <p className="label-mono text-muted-foreground">{l}</p>
              <p className="font-bold tabular-nums">{v}</p>
            </div>
          ))}
          <button
            type="button"
            onClick={restart}
            aria-label={t("Nouvelle partie", "New game")}
            className="flex items-center rounded-xl bg-primary px-3 text-primary-foreground"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
      </div>
      <div
        className="relative grid aspect-square w-full max-w-sm touch-none grid-cols-4 gap-2 rounded-2xl bg-card p-2"
        onPointerDown={(e) => (touch.current = { x: e.clientX, y: e.clientY })}
        onPointerUp={(e) => {
          const s = touch.current;
          touch.current = null;
          if (!s) return;
          const dx = e.clientX - s.x;
          const dy = e.clientY - s.y;
          if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
          play(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : dy > 0 ? "down" : "up");
        }}
      >
        {board.flat().map((v, i) => (
          <motion.div
            key={`${i}-${v}`}
            initial={{ scale: v ? 0.7 : 1 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", stiffness: 500, damping: 22 }}
            className={`flex items-center justify-center rounded-xl text-2xl font-black ${COLORS[v] ?? "bg-emerald-700 text-white"}`}
          >
            {v || ""}
          </motion.div>
        ))}
        {(over || won) && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 rounded-2xl bg-background/85 backdrop-blur-sm">
            <p className="text-2xl font-black">
              {won ? t("Tu as gagne !", "You win!") : t("Partie terminee", "Game over")}
            </p>
            <button
              type="button"
              onClick={restart}
              className="rounded-full bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground"
            >
              {t("Rejouer", "Play again")}
            </button>
          </div>
        )}
      </div>
      <p className="text-xs text-muted-foreground">
        {t(
          "Fleches ou balayage pour deplacer les tuiles.",
          "Arrow keys or swipe to move the tiles.",
        )}
      </p>
    </div>
  );
}
