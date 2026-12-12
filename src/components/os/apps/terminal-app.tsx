import { useEffect, useRef, useState, type FormEvent } from "react";
import { useApp } from "@/lib/app-context";
import { CV_URL, EMAIL, PHONE_DISPLAY } from "@/lib/content";
import { useOs, type AppId } from "@/lib/os";
import { usePortfolio } from "@/hooks/use-portfolio";
import { confetti } from "@/lib/confetti";
import { play } from "@/lib/sound";

type Line = { kind: "cmd" | "out" | "ok"; text: string };
const OPENABLE: AppId[] = [
  "about",
  "projects",
  "education",
  "internships",
  "skills",
  "certifications",
  "contact",
  "cv",
  "settings",
];

/** A real little shell: visitors type commands to explore and to open the other windows. */
export function TerminalApp() {
  const { t, toggleLang } = useApp();
  const os = useOs();
  const { projects } = usePortfolio();
  const box = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [lines, setLines] = useState<Line[]>([]);
  const [value, setValue] = useState("");
  const booted = useRef(false);

  useEffect(() => {
    if (booted.current) return;
    booted.current = true;
    const script: Line[] = [
      { kind: "cmd", text: "whoami" },
      { kind: "out", text: t.terminal.whoami },
      { kind: "cmd", text: "cat stack.txt" },
      { kind: "out", text: t.terminal.stack },
      { kind: "ok", text: t.terminal.ready },
      { kind: "out", text: t.terminal.hint },
    ];
    const timers = script.map((line, i) =>
      window.setTimeout(() => setLines((prev) => [...prev, line]), 300 * (i + 1)),
    );
    input.current?.focus({ preventScroll: true });
    return () => timers.forEach((id) => window.clearTimeout(id));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight });
  }, [lines]);

  const run = (raw: string): Line[] => {
    const [cmd = "", ...args] = raw.trim().toLowerCase().split(/\s+/);
    const out = (text: string): Line => ({ kind: "out", text });
    switch (cmd) {
      case "help":
        return [out(t.terminal.help)];
      case "whoami":
        return [out(t.terminal.whoami)];
      case "stack":
      case "cat":
        return [out(t.terminal.stack)];
      case "projets":
      case "projects":
      case "ls":
        return projects.map((p, i) => out(`${String(i + 1).padStart(2, "0")}  ${p.title}`));
      case "contact":
        return [out(EMAIL), out(PHONE_DISPLAY)];
      case "cv":
        window.open(CV_URL, "_blank", "noopener");
        return [out(t.terminal.cv)];
      case "lang":
        toggleLang();
        return [out(t.terminal.lang)];
      case "open": {
        const target = OPENABLE.find((a) => a === args[0]);
        if (!target) return [out(t.terminal.usage)];
        os.open(target);
        return [out(`${t.terminal.open} ${target}…`)];
      }
      case "sudo": {
        if (args[0] !== "hire-me") break;
        const rect = box.current?.getBoundingClientRect();
        if (rect) confetti(rect.left + rect.width / 2, rect.top + rect.height / 2);
        play("success");
        window.setTimeout(() => os.open("contact"), 900);
        return [{ kind: "ok", text: t.terminal.hire }];
      }
    }
    return [out(`${raw.trim()}: ${t.terminal.unknown}`)];
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!value.trim()) return;
    play("tick");
    if (value.trim().toLowerCase() === "clear") setLines([]);
    else setLines((prev) => [...prev, { kind: "cmd", text: value.trim() }, ...run(value)]);
    setValue("");
  };

  return (
    <div
      ref={box}
      className="flex h-full flex-col bg-foreground text-background"
      onClick={() => input.current?.focus({ preventScroll: true })}
    >
      <div
        ref={scroller}
        className="min-h-0 flex-1 overflow-y-auto px-4 py-4 font-mono text-sm leading-relaxed"
        aria-live="polite"
      >
        {lines.map((line, i) => (
          <p
            key={i}
            className={
              line.kind === "cmd"
                ? "text-background"
                : line.kind === "ok"
                  ? "text-chart-5"
                  : "text-background/60"
            }
          >
            {line.kind === "cmd" && <span className="mr-2 text-primary">$</span>}
            {line.text}
          </p>
        ))}
        <form onSubmit={onSubmit} className="mt-1 flex items-center gap-2">
          <span className="text-primary">$</span>
          <input
            ref={input}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            aria-label={t.terminal.inputLabel}
            placeholder={t.terminal.placeholder}
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            className="w-full bg-transparent text-background caret-primary outline-hidden placeholder:text-background/30"
          />
        </form>
      </div>
    </div>
  );
}
