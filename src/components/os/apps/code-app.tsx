import { FilePlus, Play, Save, Square, Trash2 } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useT } from "@/lib/i18n-os";
import { useWin } from "@/lib/os";
import { extOf, vfs, vfsStore } from "@/lib/vfs";
import { usePrompt } from "../prompt";

const SAMPLE = `// Ecris du JavaScript, puis clique sur Executer (Ctrl+Entree).
function fibonacci(n) {
  return n < 2 ? n : fibonacci(n - 1) + fibonacci(n - 2);
}
for (let i = 0; i < 10; i++) console.log('fib(' + i + ') =', fibonacci(i));
`;

type Out = { kind: "log" | "error" | "info"; text: string };

/** Runs code in a Web Worker so an infinite loop cannot freeze the desktop: it is stopped after 4 seconds. */
function runInWorker(code: string, onLine: (o: Out) => void, onDone: () => void): () => void {
  const source = `
    const send = (kind, args) => postMessage({ kind, text: args.map((a) => { try { return typeof a === 'string' ? a : JSON.stringify(a, null, 2) ?? String(a); } catch { return String(a); } }).join(' ') });
    console.log = (...a) => send('log', a); console.info = (...a) => send('info', a);
    console.warn = (...a) => send('info', a); console.error = (...a) => send('error', a);
    onmessage = async (e) => {
      try { const r = await (0, eval)(e.data); if (r !== undefined) send('info', ['=> ', r]); }
      catch (err) { send('error', [String(err && err.stack ? err.message : err)]); }
      postMessage({ kind: 'done' });
    };`;
  const url = URL.createObjectURL(new Blob([source], { type: "text/javascript" }));
  const worker = new Worker(url);
  const stop = () => {
    worker.terminate();
    URL.revokeObjectURL(url);
  };
  const timer = window.setTimeout(() => {
    onLine({ kind: "error", text: "Timeout: execution stopped after 4 s" });
    stop();
    onDone();
  }, 4000);
  worker.onmessage = (e: MessageEvent<{ kind: string; text?: string }>) => {
    if (e.data.kind === "done") {
      window.clearTimeout(timer);
      stop();
      onDone();
    } else onLine({ kind: e.data.kind as Out["kind"], text: e.data.text ?? "" });
  };
  worker.postMessage(code);
  return () => {
    window.clearTimeout(timer);
    stop();
    onDone();
  };
}

export function CodeApp() {
  const t = useT();
  const win = useWin();
  const { ask } = usePrompt();
  const tree = vfsStore.use();
  const [nodeId, setNodeId] = useState<string | null>(win.props.nodeId ?? null);
  const node = nodeId ? tree[nodeId] : undefined;
  const [code, setCode] = useState(node?.text ?? SAMPLE);
  const [saved, setSaved] = useState(node?.text ?? "");
  const [out, setOut] = useState<Out[]>([]);
  const [running, setRunning] = useState(false);
  const [html, setHtml] = useState<string | null>(null);
  const stopRef = useRef<(() => void) | null>(null);
  const gutter = useRef<HTMLDivElement>(null);
  const ext = node ? extOf(node.name) : "js";
  const dirty = code !== saved;
  const lineCount = useMemo(() => code.split("\n").length, [code]);

  useEffect(
    () => win.setTitle(`${node?.name ?? "untitled.js"}${dirty ? " *" : ""}`),
    [node?.name, dirty],
  ); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => stopRef.current?.(), []);

  const save = async () => {
    if (node) {
      vfs.setText(node.id, code);
      return setSaved(code);
    }
    const name = await ask(t("Enregistrer sous", "Save as"), "script.js");
    if (!name) return;
    setNodeId(vfs.writeText("documents", name, code).id);
    setSaved(code);
  };

  const run = () => {
    if (running) return stopRef.current?.();
    setOut([]);
    if (ext === "html") return setHtml(code);
    setHtml(null);
    if (ext !== "js" && ext !== "json")
      return setOut([
        {
          kind: "error",
          text: t(
            "Seuls JavaScript et HTML peuvent etre executes ici.",
            "Only JavaScript and HTML can run here.",
          ),
        },
      ]);
    setRunning(true);
    stopRef.current = runInWorker(
      code,
      (o) => setOut((list) => [...list, o]),
      () => setRunning(false),
    );
  };

  const onKey = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Tab") {
      e.preventDefault();
      const el = e.currentTarget;
      const { selectionStart: a, selectionEnd: b } = el;
      setCode(`${code.slice(0, a)}  ${code.slice(b)}`);
      requestAnimationFrame(() => el.setSelectionRange(a + 2, a + 2));
    } else if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      run();
    } else if ((e.ctrlKey || e.metaKey) && e.key === "s") {
      e.preventDefault();
      void save();
    }
  };

  const btn =
    "flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition-colors hover:bg-foreground/10";
  return (
    <div className="flex h-full flex-col">
      <div className="flex flex-wrap items-center gap-1 border-b border-border bg-card/60 px-2 py-1.5">
        <button
          type="button"
          onClick={run}
          className={`${btn} ${running ? "bg-destructive text-destructive-foreground hover:bg-destructive" : "bg-primary text-primary-foreground hover:bg-primary"}`}
        >
          {running ? <Square className="h-4 w-4" /> : <Play className="h-4 w-4" />}
          {running ? t("Arreter", "Stop") : t("Executer", "Run")}
        </button>
        <button type="button" className={btn} onClick={() => void save()}>
          <Save className="h-4 w-4" />
          {t("Enregistrer", "Save")}
        </button>
        <button
          type="button"
          className={btn}
          onClick={() => {
            setNodeId(null);
            setCode(SAMPLE);
            setSaved("");
            setOut([]);
            setHtml(null);
          }}
        >
          <FilePlus className="h-4 w-4" />
          {t("Nouveau", "New")}
        </button>
        <span className="ml-auto label-mono text-muted-foreground">{ext.toUpperCase()}</span>
      </div>
      <div className="grid min-h-0 flex-1 @3xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="flex min-h-0 min-w-0 bg-[#0f1419] font-mono text-[13px] text-slate-200">
          <div
            ref={gutter}
            aria-hidden
            className="w-11 shrink-0 select-none overflow-hidden bg-black/20 py-3 pr-2 text-right leading-6 text-slate-500"
          >
            {Array.from({ length: lineCount }, (_, i) => (
              <div key={i}>{i + 1}</div>
            ))}
          </div>
          <textarea
            value={code}
            onChange={(e) => setCode(e.target.value)}
            onKeyDown={onKey}
            onScroll={(e) =>
              gutter.current && (gutter.current.scrollTop = e.currentTarget.scrollTop)
            }
            spellCheck={false}
            wrap="off"
            aria-label={t("Code source", "Source code")}
            className="min-h-0 flex-1 resize-none overflow-auto bg-transparent p-3 leading-6 outline-hidden"
          />
        </div>
        <div className="flex min-h-0 flex-col border-t border-border @3xl:border-l @3xl:border-t-0">
          <div className="flex items-center justify-between border-b border-border bg-card/60 px-3 py-1.5">
            <span className="label-mono text-muted-foreground">
              {html ? t("Apercu", "Preview") : t("Console", "Console")}
            </span>
            <button
              type="button"
              onClick={() => {
                setOut([]);
                setHtml(null);
              }}
              aria-label={t("Effacer", "Clear")}
              className="rounded p-1 hover:bg-foreground/10"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
          {html !== null ? (
            <iframe
              title="Preview"
              sandbox="allow-scripts"
              srcDoc={html}
              className="min-h-0 flex-1 bg-white"
            />
          ) : (
            <div
              data-selectable
              className="min-h-0 flex-1 overflow-auto bg-[#0b0f14] p-3 font-mono text-xs"
            >
              {out.length === 0 && (
                <p className="text-slate-500">
                  {t("La sortie apparait ici.", "Output appears here.")}
                </p>
              )}
              {out.map((o, i) => (
                <pre
                  key={i}
                  className={`whitespace-pre-wrap break-words ${o.kind === "error" ? "text-red-400" : o.kind === "info" ? "text-sky-300" : "text-slate-200"}`}
                >
                  {o.text}
                </pre>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
