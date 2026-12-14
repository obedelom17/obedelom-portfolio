import { Eye, FilePlus, Minus, Plus, Save, Type } from "lucide-react";
import { useEffect, useState } from "react";
import { useT } from "@/lib/i18n-os";
import { renderMarkdown } from "@/lib/markdown";
import { useWin } from "@/lib/os";
import { extOf, vfs, vfsStore } from "@/lib/vfs";
import { usePrompt } from "../prompt";

export function TextEditApp() {
  const t = useT();
  const win = useWin();
  const { ask } = usePrompt();
  const tree = vfsStore.use();
  const [nodeId, setNodeId] = useState<string | null>(win.props.nodeId ?? null);
  const node = nodeId ? tree[nodeId] : undefined;
  const [text, setText] = useState(node?.text ?? "");
  const [saved, setSaved] = useState(node?.text ?? "");
  const [mono, setMono] = useState(false);
  const [size, setSize] = useState(15);
  const [preview, setPreview] = useState(false);
  const dirty = text !== saved;
  const isMd = node ? extOf(node.name) === "md" : false;

  useEffect(() => {
    if (win.props.nodeId && win.props.nodeId !== nodeId) {
      const n = vfsStore.get()[win.props.nodeId];
      setNodeId(win.props.nodeId);
      setText(n?.text ?? "");
      setSaved(n?.text ?? "");
    }
  }, [win.props.nodeId, nodeId]);
  useEffect(
    () => win.setTitle(`${node?.name ?? t("Sans titre", "Untitled")}${dirty ? " *" : ""}`),
    [node?.name, dirty, t],
  ); // eslint-disable-line react-hooks/exhaustive-deps

  const save = async (as = false) => {
    if (node && !as) {
      vfs.setText(node.id, text);
      setSaved(text);
      return;
    }
    const name = await ask(
      t("Enregistrer sous", "Save as"),
      node ? `${node.name}` : t("Sans titre.txt", "Untitled.txt"),
    );
    if (!name) return;
    const created = vfs.writeText("documents", name, text);
    setNodeId(created.id);
    setSaved(text);
  };
  const fresh = () => {
    setNodeId(null);
    setText("");
    setSaved("");
  };

  const btn =
    "flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition-colors hover:bg-foreground/10";
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;

  return (
    <div
      className="flex h-full flex-col"
      onKeyDown={(e) =>
        (e.ctrlKey || e.metaKey) && e.key === "s" && (e.preventDefault(), void save())
      }
    >
      <div className="flex flex-wrap items-center gap-1 border-b border-border bg-card/60 px-2 py-1.5">
        <button type="button" className={btn} onClick={fresh}>
          <FilePlus className="h-4 w-4" />
          {t("Nouveau", "New")}
        </button>
        <button type="button" className={btn} onClick={() => void save()}>
          <Save className="h-4 w-4" />
          {t("Enregistrer", "Save")}
        </button>
        <button type="button" className={btn} onClick={() => void save(true)}>
          {t("Enregistrer sous", "Save as")}
        </button>
        <span className="mx-1 h-5 w-px bg-border" />
        <button
          type="button"
          className={btn}
          onClick={() => setSize((s) => Math.max(10, s - 1))}
          aria-label="Smaller"
        >
          <Minus className="h-4 w-4" />
        </button>
        <span className="text-xs tabular-nums text-muted-foreground">{size}px</span>
        <button
          type="button"
          className={btn}
          onClick={() => setSize((s) => Math.min(32, s + 1))}
          aria-label="Larger"
        >
          <Plus className="h-4 w-4" />
        </button>
        <button type="button" className={btn} aria-pressed={mono} onClick={() => setMono(!mono)}>
          <Type className="h-4 w-4" />
          {t("Chasse fixe", "Monospace")}
        </button>
        {isMd && (
          <button
            type="button"
            className={btn}
            aria-pressed={preview}
            onClick={() => setPreview(!preview)}
          >
            <Eye className="h-4 w-4" />
            {t("Apercu", "Preview")}
          </button>
        )}
      </div>
      {preview && isMd ? (
        <div
          data-selectable
          className="min-h-0 flex-1 overflow-auto p-6"
          style={{ fontSize: size }}
        >
          {renderMarkdown(text)}
        </div>
      ) : (
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          spellCheck
          placeholder={t("Commence a ecrire...", "Start typing...")}
          aria-label={t("Contenu du document", "Document content")}
          style={{ fontSize: size }}
          className={`min-h-0 flex-1 resize-none bg-background p-5 leading-relaxed outline-hidden ${mono ? "font-mono" : ""}`}
        />
      )}
      <div className="flex justify-between border-t border-border bg-card/60 px-3 py-1 text-xs text-muted-foreground">
        <span>
          {words} {t("mots", "words")} - {text.length} {t("caracteres", "characters")}
        </span>
        <span>{dirty ? t("Modifie", "Edited") : t("Enregistre", "Saved")}</span>
      </div>
    </div>
  );
}
