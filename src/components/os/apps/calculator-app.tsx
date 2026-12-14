import { useEffect, useState } from "react";
import { evaluate, formatNumber } from "@/lib/calc";
import { useT } from "@/lib/i18n-os";
import { useIsActive } from "@/lib/os";

const STANDARD = [
  ["AC", "⌫", "%", "÷"],
  ["7", "8", "9", "×"],
  ["4", "5", "6", "-"],
  ["1", "2", "3", "+"],
  ["(", "0", ".", "="],
];
const SCIENTIFIC = [
  ["sin(", "cos(", "tan(", "^"],
  ["log(", "ln(", "√(", "!"],
  ["π", "e", ")", "Ans"],
];

export function CalculatorApp() {
  const t = useT();
  const active = useIsActive();
  const [expr, setExpr] = useState("");
  const [result, setResult] = useState("0");
  const [last, setLast] = useState("0");
  const [history, setHistory] = useState<{ expr: string; result: string }[]>([]);
  const [sci, setSci] = useState(false);
  const [deg, setDeg] = useState(true);
  const [justEvaluated, setJustEvaluated] = useState(false);

  const compute = (text: string) => {
    try {
      return formatNumber(evaluate(text, { degrees: deg }));
    } catch {
      return null;
    }
  };

  const press = (key: string) => {
    if (key === "AC") {
      setExpr("");
      setResult("0");
      return;
    }
    if (key === "⌫") return setExpr((e) => e.replace(/(sin\(|cos\(|tan\(|log\(|ln\(|√\(|.)$/, ""));
    if (key === "=") {
      if (!expr) return;
      const value = compute(expr);
      if (value === null) return setResult(t("Erreur", "Error"));
      setHistory((h) => [{ expr, result: value }, ...h].slice(0, 30));
      setLast(value);
      setResult(value);
      setExpr(value);
      setJustEvaluated(true);
      return;
    }
    const text = key === "Ans" ? last : key;
    const isOperator = /^[+\-×÷^%!]$/.test(key);
    setExpr((e) => (justEvaluated && !isOperator ? text : `${e}${text}`));
    setJustEvaluated(false);
  };

  useEffect(() => {
    if (!expr || justEvaluated) return;
    const value = compute(expr);
    if (value !== null) setResult(value);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [expr, deg]);

  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => {
      if (
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        (e.target instanceof HTMLElement && /INPUT|TEXTAREA/.test(e.target.tagName))
      )
        return;
      const map: Record<string, string> = {
        Enter: "=",
        "=": "=",
        Backspace: "⌫",
        Escape: "AC",
        "*": "×",
        "/": "÷",
        Delete: "AC",
      };
      const key = map[e.key] ?? (/^[0-9.+\-()%^!]$/.test(e.key) ? e.key : null);
      if (key) {
        e.preventDefault();
        press(key);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const cell = (k: string, scientific = false) => {
    const op = /^[÷×\-+=]$/.test(k);
    return (
      <button
        key={k}
        type="button"
        onClick={() => press(k)}
        className={`h-12 rounded-xl text-lg font-semibold transition-all active:scale-95 ${k === "=" ? "bg-primary text-primary-foreground" : op ? "bg-primary/25 text-primary hover:bg-primary/35" : scientific || ["AC", "⌫", "%"].includes(k) ? "bg-secondary/80 text-sm hover:bg-foreground/15" : "bg-secondary hover:bg-foreground/15"}`}
      >
        {k}
      </button>
    );
  };

  return (
    <div className="flex h-full">
      <div className="flex min-w-0 flex-1 flex-col p-3">
        <div className="mb-2 flex items-center justify-between">
          <div className="flex gap-1">
            <button
              type="button"
              onClick={() => setSci(!sci)}
              aria-pressed={sci}
              className={`rounded-full px-3 py-1 text-xs font-semibold ${sci ? "bg-primary text-primary-foreground" : "bg-secondary"}`}
            >
              {t("Scientifique", "Scientific")}
            </button>
            {sci && (
              <button
                type="button"
                onClick={() => setDeg(!deg)}
                className="rounded-full bg-secondary px-3 py-1 text-xs font-semibold"
              >
                {deg ? "DEG" : "RAD"}
              </button>
            )}
          </div>
        </div>
        <div
          className="mb-3 flex min-h-28 flex-col justify-end rounded-2xl bg-card p-4 text-right"
          data-selectable
        >
          <p className="min-h-5 break-all text-sm text-muted-foreground">{expr || " "}</p>
          <p className="break-all text-4xl font-light tabular-nums @sm:text-5xl">{result}</p>
        </div>
        {sci && (
          <div className="mb-2 grid grid-cols-4 gap-2">
            {SCIENTIFIC.flat().map((k) => cell(k, true))}
          </div>
        )}
        <div className="grid grid-cols-4 gap-2">{STANDARD.flat().map((k) => cell(k))}</div>
      </div>
      <aside className="hidden w-44 shrink-0 overflow-auto border-l border-border bg-card/50 p-2 @lg:block">
        <p className="label-mono px-1 py-1 text-muted-foreground">{t("Historique", "History")}</p>
        {history.length === 0 && (
          <p className="px-1 text-xs text-muted-foreground">{t("Vide", "Empty")}</p>
        )}
        {history.map((h, i) => (
          <button
            key={i}
            type="button"
            onClick={() => {
              setExpr(h.result);
              setJustEvaluated(true);
              setResult(h.result);
            }}
            className="mb-1 block w-full rounded-lg p-2 text-right hover:bg-foreground/5"
          >
            <span className="block truncate text-xs text-muted-foreground">{h.expr}</span>
            <span className="block truncate text-sm font-semibold">{h.result}</span>
          </button>
        ))}
      </aside>
    </div>
  );
}
