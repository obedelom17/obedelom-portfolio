import { Bomb, Flag, RotateCcw } from "lucide-react";
import { useEffect, useState } from "react";
import { useT } from "@/lib/i18n-os";
import { blankField, hasWon, plantMines, reveal, type Field } from "@/lib/games";
import { beep } from "@/lib/beep";

const LEVELS = {
  easy: { rows: 9, cols: 9, mines: 10 },
  medium: { rows: 12, cols: 12, mines: 24 },
  hard: { rows: 16, cols: 16, mines: 40 },
} as const;
const COLORS = [
  "",
  "text-blue-500",
  "text-green-600",
  "text-red-500",
  "text-indigo-600",
  "text-amber-700",
  "text-teal-600",
  "text-foreground",
  "text-muted-foreground",
];

export function MinesweeperApp() {
  const t = useT();
  const [level, setLevel] = useState<keyof typeof LEVELS>("easy");
  const cfg = LEVELS[level];
  const [field, setField] = useState<Field>(() => blankField(cfg.rows, cfg.cols));
  const [started, setStarted] = useState(false);
  const [state, setState] = useState<"play" | "won" | "lost">("play");
  const [flagMode, setFlagMode] = useState(false);
  const [seconds, setSeconds] = useState(0);

  const reset = (l = level) => {
    setField(blankField(LEVELS[l].rows, LEVELS[l].cols));
    setStarted(false);
    setState("play");
    setSeconds(0);
  };
  useEffect(() => {
    if (!started || state !== "play") return;
    const id = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [started, state]);

  const flags = field.flat().filter((c) => c.flag).length;
  const toggleFlag = (r: number, c: number) => {
    if (state !== "play" || field[r]![c]!.open) return;
    setField((f) =>
      f.map((row, ri) =>
        row.map((cell, ci) => (ri === r && ci === c ? { ...cell, flag: !cell.flag } : cell)),
      ),
    );
  };
  const click = (r: number, c: number) => {
    if (state !== "play") return;
    if (flagMode) return toggleFlag(r, c);
    let current = field;
    if (!started) {
      current = plantMines(cfg.rows, cfg.cols, cfg.mines, [r, c]);
      setStarted(true);
    }
    const cell = current[r]![c]!;
    if (cell.flag || cell.open) return;
    if (cell.mine) {
      setField(current.map((row) => row.map((x) => (x.mine ? { ...x, open: true } : x))));
      setState("lost");
      beep(120, 0.4, 0.3, "sawtooth");
      return;
    }
    const next = reveal(current, r, c);
    setField(next);
    if (hasWon(next)) {
      setState("won");
      beep(880, 0.3, 0.2);
    }
  };

  return (
    <div className="flex h-full flex-col items-center gap-3 overflow-auto p-3">
      <div className="flex w-full max-w-md flex-wrap items-center justify-between gap-2">
        <select
          value={level}
          onChange={(e) => {
            const l = e.target.value as keyof typeof LEVELS;
            setLevel(l);
            reset(l);
          }}
          aria-label={t("Niveau", "Level")}
          className="rounded-lg bg-secondary px-2 py-1.5 text-sm font-semibold"
        >
          <option value="easy">{t("Facile", "Easy")}</option>
          <option value="medium">{t("Moyen", "Medium")}</option>
          <option value="hard">{t("Difficile", "Hard")}</option>
        </select>
        <span className="flex items-center gap-1.5 text-sm font-bold tabular-nums">
          <Bomb className="h-4 w-4" />
          {cfg.mines - flags}
        </span>
        <button
          type="button"
          onClick={() => reset()}
          aria-label={t("Nouvelle partie", "New game")}
          className="rounded-full bg-primary p-2 text-primary-foreground"
        >
          <RotateCcw className="h-4 w-4" />
        </button>
        <span className="text-sm font-bold tabular-nums">{String(seconds).padStart(3, "0")}s</span>
        <button
          type="button"
          onClick={() => setFlagMode(!flagMode)}
          aria-pressed={flagMode}
          className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${flagMode ? "bg-primary text-primary-foreground" : "bg-secondary"}`}
        >
          <Flag className="h-3.5 w-3.5" />
          {t("Drapeau", "Flag")}
        </button>
      </div>
      {state !== "play" && (
        <p
          className={`text-lg font-black ${state === "won" ? "text-primary" : "text-destructive"}`}
        >
          {state === "won"
            ? t("Bravo, tu as gagne !", "You won!")
            : t("Boum ! Perdu.", "Boom! You lost.")}
        </p>
      )}
      <div
        className="grid gap-0.5 rounded-xl bg-card p-1.5"
        style={{
          gridTemplateColumns: `repeat(${cfg.cols}, minmax(0, 1fr))`,
          width: "min(100%, 28rem)",
        }}
        onContextMenu={(e) => e.preventDefault()}
      >
        {field.map((row, r) =>
          row.map((cell, c) => (
            <button
              key={`${r}-${c}`}
              type="button"
              onClick={() => click(r, c)}
              onContextMenu={(e) => {
                e.preventDefault();
                toggleFlag(r, c);
              }}
              aria-label={`${r + 1},${c + 1}`}
              className={`flex aspect-square items-center justify-center rounded-[4px] text-xs font-black transition-colors sm:text-sm ${cell.open ? (cell.mine ? "bg-destructive/80 text-white" : "bg-background") : "bg-secondary hover:bg-foreground/15"}`}
            >
              {cell.open ? (
                cell.mine ? (
                  <Bomb className="h-3.5 w-3.5" />
                ) : cell.n > 0 ? (
                  <span className={COLORS[cell.n]}>{cell.n}</span>
                ) : null
              ) : cell.flag ? (
                <Flag className="h-3.5 w-3.5 text-destructive" />
              ) : null}
            </button>
          )),
        )}
      </div>
      <p className="text-xs text-muted-foreground">
        {t(
          "Clic droit (ou mode Drapeau) pour poser un drapeau.",
          "Right-click (or Flag mode) to place a flag.",
        )}
      </p>
    </div>
  );
}
