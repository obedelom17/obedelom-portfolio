import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { usePortfolio } from "@/hooks/use-portfolio";
import { useApp } from "@/lib/app-context";
import { APP_LIST, APPS_BY_ID } from "@/lib/apps-meta";
import { evaluate, formatNumber } from "@/lib/calc";
import { CV_URL, EMAIL, PHONE_DISPLAY } from "@/lib/content";
import { confetti } from "@/lib/confetti";
import { useT } from "@/lib/i18n-os";
import { useOs, useWin } from "@/lib/os";
import { ACCENTS, setSetting, useSettings, WALLPAPERS, type AccentId } from "@/lib/settings";
import { play } from "@/lib/sound";
import { useSystem } from "@/lib/system";
import {
  childrenOf,
  formatSize,
  pathOf,
  resolvePath,
  ROOT,
  vfs,
  vfsStore,
  type VNode,
} from "@/lib/vfs";

type Line = { kind: "cmd" | "out" | "err" | "ok"; text: string };
const COMMANDS = [
  "help",
  "clear",
  "ls",
  "cd",
  "pwd",
  "cat",
  "echo",
  "mkdir",
  "touch",
  "rm",
  "mv",
  "cp",
  "tree",
  "date",
  "whoami",
  "hostname",
  "uname",
  "uptime",
  "neofetch",
  "history",
  "open",
  "apps",
  "ps",
  "kill",
  "theme",
  "accent",
  "wallpaper",
  "lang",
  "calc",
  "projects",
  "contact",
  "cv",
  "stack",
  "cowsay",
  "fortune",
  "lock",
  "sleep",
  "reboot",
  "shutdown",
  "exit",
  "sudo",
  "matrix",
  "about",
];
const FORTUNES = [
  "Un bon programme est un programme qui compile du premier coup. Cela n'arrive jamais.",
  "Il n'y a que deux difficultes en informatique: invalider un cache, nommer les choses et les erreurs d'un.",
  "Mesure deux fois, deploie une fois.",
  "Le meilleur code est celui qu'on n'a pas a ecrire.",
];
const BOOT_AT = typeof performance === "undefined" ? 0 : Date.now();

const tokenize = (line: string) =>
  [...line.matchAll(/"([^"]*)"|'([^']*)'|(\S+)/g)].map((m) => m[1] ?? m[2] ?? m[3] ?? "");

export function TerminalApp() {
  const t = useT();
  const os = useOs();
  const sys = useSystem();
  const win = useWin();
  const s = useSettings();
  const { toggleLang } = useApp();
  const { projects } = usePortfolio();
  const [lines, setLines] = useState<Line[]>([]);
  const [value, setValue] = useState("");
  const [cwd, setCwd] = useState("documents");
  const [history, setHistory] = useState<string[]>([]);
  const [cursor, setCursor] = useState(-1);
  const input = useRef<HTMLInputElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const booted = useRef(false);

  useEffect(() => {
    if (booted.current) return;
    booted.current = true;
    setLines([
      {
        kind: "ok",
        text: t(
          "ObedOS Terminal 1.0 - tape 'help' pour la liste des commandes.",
          "ObedOS Terminal 1.0 - type 'help' for the list of commands.",
        ),
      },
      {
        kind: "out",
        text: t(
          "Astuce: Tab complete les noms, la fleche haut rappelle l'historique.",
          "Tip: Tab completes names, the up arrow recalls history.",
        ),
      },
    ]);
    input.current?.focus({ preventScroll: true });
  }, [t]);
  useEffect(() => {
    if (scroller.current) scroller.current.scrollTop = scroller.current.scrollHeight;
  }, [lines]);

  const prompt = `${s.userName.toLowerCase()}@obedos:${pathOf(vfsStore.get(), cwd)}$`;

  const run = (raw: string): { out: Line[]; clear?: boolean } => {
    const tree = vfsStore.get();
    const out = (text: string): Line => ({ kind: "out", text });
    const err = (text: string): Line => ({ kind: "err", text });
    const ok = (text: string): Line => ({ kind: "ok", text });
    let expanded = raw
      .replace(/\$USER/g, s.userName.toLowerCase())
      .replace(/\$HOME/g, "/")
      .replace(/\$PWD/g, pathOf(tree, cwd));
    let redirect: { file: string; append: boolean } | null = null;
    const redir = /\s(>>|>)\s*("[^"]+"|\S+)\s*$/.exec(expanded);
    if (redir) {
      redirect = { file: (redir[2] ?? "").replace(/"/g, ""), append: redir[1] === ">>" };
      expanded = expanded.slice(0, redir.index);
    }
    const [cmd = "", ...args] = tokenize(expanded);
    const flags = args.filter((a) => a.startsWith("-")).join("");
    const rest = args.filter((a) => !a.startsWith("-"));
    const find = (p: string) => resolvePath(tree, cwd, p);
    let result: Line[] = [];

    switch (cmd) {
      case "":
        break;
      case "help":
        result = [
          out("help clear ls [-l] cd pwd cat echo mkdir touch rm [-r] mv cp tree"),
          out("date whoami hostname uname uptime neofetch history ps kill apps"),
          out(
            "open <app|chemin>  theme <light|dark|auto>  accent <couleur>  wallpaper <nom>  lang",
          ),
          out("calc <expression>  projects  stack  contact  cv  cowsay  fortune  matrix"),
          out("lock  sleep  reboot  shutdown  exit  sudo hire-me"),
        ];
        break;
      case "ls": {
        const dir = rest[0] ? find(rest[0]) : tree[cwd];
        if (!dir) return { out: [err(`ls: ${rest[0]}: ${t("introuvable", "not found")}`)] };
        if (dir.kind === "file") return { out: [out(dir.name)] };
        const kids = childrenOf(tree, dir.id);
        result = flags.includes("l")
          ? kids.map((n) =>
              out(
                `${n.kind === "dir" ? "d" : "-"}rw-r--r--  ${formatSize(n.size).padStart(9)}  ${new Date(n.modified).toLocaleDateString()}  ${n.name}${n.kind === "dir" ? "/" : ""}`,
              ),
            )
          : [
              out(
                kids.map((n) => (n.kind === "dir" ? `${n.name}/` : n.name)).join("   ") ||
                  t("(vide)", "(empty)"),
              ),
            ];
        break;
      }
      case "cd": {
        const target = rest[0] ? find(rest[0]) : tree[ROOT];
        if (!target || target.kind !== "dir")
          return {
            out: [err(`cd: ${rest[0] ?? ""}: ${t("dossier introuvable", "no such directory")}`)],
          };
        setCwd(target.id);
        break;
      }
      case "pwd":
        result = [out(pathOf(tree, cwd))];
        break;
      case "cat": {
        if (!rest.length) return { out: [err("cat: " + t("fichier manquant", "missing file"))] };
        for (const p of rest) {
          const n = find(p);
          if (!n || n.kind === "dir")
            result.push(err(`cat: ${p}: ${t("introuvable", "not found")}`));
          else if (n.blob) result.push(err(`cat: ${p}: ${t("fichier binaire", "binary file")}`));
          else (n.text ?? "").split("\n").forEach((l) => result.push(out(l)));
        }
        break;
      }
      case "echo":
        result = [out(rest.join(" "))];
        break;
      case "mkdir":
        rest.forEach((p) => vfs.mkdir(cwd, p));
        break;
      case "touch":
        rest.forEach((p) => !find(p) && vfs.writeText(cwd, p, ""));
        break;
      case "rm": {
        for (const p of rest) {
          const n = find(p);
          if (!n) result.push(err(`rm: ${p}: ${t("introuvable", "not found")}`));
          else if (n.kind === "dir" && !flags.includes("r"))
            result.push(
              err(`rm: ${p}: ${t("est un dossier (utilise -r)", "is a directory (use -r)")}`),
            );
          else vfs.trash(n.id);
        }
        if (!result.length) result = [out(t("Deplace vers la Corbeille.", "Moved to Trash."))];
        break;
      }
      case "mv":
      case "cp": {
        const [from, to] = rest;
        const src = from ? find(from) : null;
        if (!src || !to)
          return { out: [err(`${cmd}: ${t("usage", "usage")} ${cmd} <source> <dest>`)] };
        const dest = find(to);
        if (dest?.kind === "dir") {
          if (cmd === "mv") vfs.move(src.id, dest.id);
          else void vfs.copy(src.id, dest.id);
        } else if (cmd === "mv") vfs.rename(src.id, to);
        else if (src.kind === "file") {
          const text = src.text ?? "";
          vfs.writeText(cwd, to, text, src.mime);
        }
        break;
      }
      case "tree": {
        const walk = (id: string, prefix: string, depth: number) => {
          const kids = childrenOf(tree, id);
          kids.forEach((n, i) => {
            const last = i === kids.length - 1;
            result.push(
              out(`${prefix}${last ? "└── " : "├── "}${n.name}${n.kind === "dir" ? "/" : ""}`),
            );
            if (n.kind === "dir" && depth < 3)
              walk(n.id, prefix + (last ? "    " : "│   "), depth + 1);
          });
        };
        result = [out(pathOf(tree, cwd))];
        walk(cwd, "", 0);
        break;
      }
      case "date":
        result = [out(new Date().toLocaleString())];
        break;
      case "whoami":
        result = [out(s.userName.toLowerCase())];
        break;
      case "hostname":
        result = [out("obedos")];
        break;
      case "uname":
        result = [out("ObedOS 1.0 React/Vite web x86_64")];
        break;
      case "uptime": {
        const sec = Math.floor((Date.now() - BOOT_AT) / 1000);
        result = [
          out(
            `up ${Math.floor(sec / 60)} min ${sec % 60} s, ${os.wins.length} ${t("fenetres", "windows")}`,
          ),
        ];
        break;
      }
      case "neofetch": {
        const nav = navigator as Navigator & { deviceMemory?: number };
        result = [
          ok(`${s.userName.toLowerCase()}@obedos`),
          out("-------------------"),
          out("OS:        ObedOS 1.0"),
          out(`Shell:     obsh`),
          out(`Theme:     ${s.theme} / ${s.accent}`),
          out(`Apps:      ${APP_LIST.filter((a) => !s.removedApps.includes(a.id)).length}`),
          out(`CPU:       ${nav.hardwareConcurrency ?? "?"} cores`),
          out(`Memory:    ${nav.deviceMemory ? `${nav.deviceMemory} GB` : "n/a"}`),
          out(`Display:   ${screen.width}x${screen.height}`),
          out(`Locale:    ${nav.language}`),
        ];
        break;
      }
      case "history":
        result = history.map((h, i) => out(`${String(i + 1).padStart(3)}  ${h}`));
        break;
      case "apps":
        result = [
          out(
            APP_LIST.filter((a) => !a.hidden)
              .map((a) => a.id)
              .join("  "),
          ),
        ];
        break;
      case "ps":
        result = os.wins.length
          ? os.wins.map((w) => out(`${w.id.padEnd(22)} ${w.minimized ? "minimized" : "running"}`))
          : [out(t("Aucun processus", "No processes"))];
        break;
      case "kill": {
        const w = os.wins.find((x) => x.id === rest[0] || x.app === rest[0]);
        if (!w)
          return {
            out: [err(`kill: ${rest[0] ?? ""}: ${t("processus introuvable", "no such process")}`)],
          };
        os.close(w.id);
        break;
      }
      case "open": {
        const arg = rest[0] ?? "";
        if (APPS_BY_ID[arg] && !APPS_BY_ID[arg]?.hidden) {
          os.open(arg);
          return { out: [ok(`${t("Ouverture de", "Opening")} ${arg}...`)] };
        }
        const n = arg ? find(arg) : null;
        if (!n)
          return {
            out: [
              err(
                `open: ${arg || "?"}: ${t("introuvable. Essaie 'apps'.", "not found. Try 'apps'.")}`,
              ),
            ],
          };
        os.openNode(n);
        break;
      }
      case "theme":
        if (!["light", "dark", "auto"].includes(rest[0] ?? ""))
          return { out: [err("usage: theme <light|dark|auto>")] };
        setSetting("theme", rest[0] as "light" | "dark" | "auto");
        break;
      case "accent":
        if (!(rest[0] && rest[0] in ACCENTS))
          return { out: [err(`usage: accent <${Object.keys(ACCENTS).join("|")}>`)] };
        setSetting("accent", rest[0] as AccentId);
        break;
      case "wallpaper":
        if (!WALLPAPERS.includes(rest[0] as (typeof WALLPAPERS)[number]))
          return { out: [err(`usage: wallpaper <${WALLPAPERS.join("|")}>`)] };
        setSetting("wallpaper", rest[0] ?? "aurora");
        break;
      case "matrix":
        setSetting("wallpaper", "matrix");
        result = [ok("Wake up, " + s.userName + "...")];
        break;
      case "lang":
        toggleLang();
        break;
      case "calc":
        try {
          result = [out(formatNumber(evaluate(rest.join(" "))))];
        } catch (e) {
          result = [err(e instanceof Error ? e.message : "error")];
        }
        break;
      case "projects":
        result = projects.map((p, i) =>
          out(`${String(i + 1).padStart(2, "0")}  ${p.title}  [${p.status}]`),
        );
        break;
      case "stack":
        result = [
          out(
            "React · TypeScript · Next.js · Tailwind · Supabase/Neon · PostgreSQL · Flutter · Java",
          ),
        ];
        break;
      case "about":
      case "whoami2":
        os.open("about");
        break;
      case "contact":
        result = [out(EMAIL), out(PHONE_DISPLAY)];
        break;
      case "cv":
        window.open(CV_URL, "_blank", "noopener");
        break;
      case "cowsay": {
        const msg = rest.join(" ") || "Meuh";
        const bar = "-".repeat(msg.length + 2);
        result = [
          ` ${bar}`,
          `< ${msg} >`,
          ` ${bar}`,
          "        \\   ^__^",
          "         \\  (oo)\\_______",
          "            (__)\\       )\\/\\",
          "                ||----w |",
          "                ||     ||",
        ].map(out);
        break;
      }
      case "fortune":
        result = [out(FORTUNES[Math.floor(Math.random() * FORTUNES.length)] ?? "")];
        break;
      case "lock":
        sys.lock();
        break;
      case "sleep":
        sys.sleep();
        break;
      case "reboot":
        sys.restart();
        break;
      case "shutdown":
        sys.shutdown();
        break;
      case "exit":
        win.close();
        break;
      case "sudo":
        if (rest[0] === "hire-me") {
          const rect = box.current?.getBoundingClientRect();
          if (rect) confetti(rect.left + rect.width / 2, rect.top + rect.height / 2);
          play("success");
          window.setTimeout(() => os.open("contact"), 900);
          return {
            out: [
              ok(
                t(
                  "Excellente decision. Ouverture du formulaire de contact...",
                  "Excellent decision. Opening the contact form...",
                ),
              ),
            ],
          };
        }
        return {
          out: [
            err(
              t(
                "sudo: tu n'es pas dans le fichier sudoers. Cet incident sera signale.",
                "sudo: you are not in the sudoers file. This incident will be reported.",
              ),
            ),
          ],
        };
      case "clear":
        return { out: [], clear: true };
      default:
        return {
          out: [
            err(
              `${cmd}: ${t("commande introuvable. Tape 'help'.", "command not found. Type 'help'.")}`,
            ),
          ],
        };
    }

    if (redirect) {
      const text = result.map((l) => l.text).join("\n");
      const existing = find(redirect.file);
      if (existing && existing.kind === "file")
        vfs.setText(
          existing.id,
          redirect.append ? `${existing.text ?? ""}${existing.text ? "\n" : ""}${text}` : text,
        );
      else vfs.writeText(cwd, redirect.file, text);
      return { out: [] };
    }
    return { out: result };
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const line = value.trim();
    setValue("");
    setCursor(-1);
    if (!line) return;
    play("tick");
    setHistory((h) => [...h, line]);
    const result = run(line);
    setLines((prev) =>
      result.clear ? [] : [...prev, { kind: "cmd", text: `${prompt} ${line}` }, ...result.out],
    );
  };

  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowUp") {
      e.preventDefault();
      const next = Math.min(cursor + 1, history.length - 1);
      setCursor(next);
      setValue(history[history.length - 1 - next] ?? "");
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      const next = Math.max(cursor - 1, -1);
      setCursor(next);
      setValue(next < 0 ? "" : (history[history.length - 1 - next] ?? ""));
    } else if (e.key === "Tab") {
      e.preventDefault();
      const parts = value.split(/\s+/);
      const last = parts[parts.length - 1] ?? "";
      if (parts.length === 1) {
        const hit = COMMANDS.filter((c) => c.startsWith(last));
        if (hit.length === 1) setValue(`${hit[0]} `);
        else if (hit.length > 1) setLines((p) => [...p, { kind: "out", text: hit.join("   ") }]);
      } else {
        const tree = vfsStore.get();
        const slash = last.lastIndexOf("/");
        const dir =
          slash >= 0 ? resolvePath(tree, cwd, last.slice(0, slash + 1) || "/") : tree[cwd];
        const stem = last.slice(slash + 1).toLowerCase();
        const hit = dir
          ? childrenOf(tree, dir.id).filter((n: VNode) => n.name.toLowerCase().startsWith(stem))
          : [];
        if (hit.length === 1 && hit[0])
          setValue(
            `${parts.slice(0, -1).join(" ")} ${last.slice(0, slash + 1)}${hit[0].name.includes(" ") ? `"${hit[0].name}"` : hit[0].name}${hit[0].kind === "dir" ? "/" : ""}`.trim(),
          );
      }
    } else if (e.key === "l" && e.ctrlKey) {
      e.preventDefault();
      setLines([]);
    }
  };

  return (
    <div
      ref={box}
      className="flex h-full flex-col bg-[#0b0f14] font-mono text-[#d1fae5]"
      onClick={() => input.current?.focus({ preventScroll: true })}
    >
      <div
        ref={scroller}
        data-selectable
        className="min-h-0 flex-1 overflow-y-auto px-4 py-3 text-[13px] leading-relaxed"
        aria-live="polite"
      >
        {lines.map((l, i) => (
          <p
            key={i}
            className={`whitespace-pre-wrap break-words ${l.kind === "cmd" ? "text-white" : l.kind === "err" ? "text-red-400" : l.kind === "ok" ? "text-emerald-400" : "text-[#9fb3b0]"}`}
          >
            {l.text}
          </p>
        ))}
        <form onSubmit={submit} className="flex items-center gap-2">
          <span className="shrink-0 text-emerald-400">{prompt}</span>
          <input
            ref={input}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={onKey}
            aria-label="Terminal"
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            className="min-w-0 flex-1 bg-transparent text-white caret-emerald-400 outline-hidden"
          />
        </form>
      </div>
    </div>
  );
}
