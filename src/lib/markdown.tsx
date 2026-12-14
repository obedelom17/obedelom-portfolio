import type { ReactNode } from "react";

/** A small Markdown renderer: headings, emphasis, code, lists, quotes, links and rules. */
function inline(text: string, key: string): ReactNode[] {
  const out: ReactNode[] = [];
  const pattern = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/g;
  let last = 0;
  let i = 0;
  for (const m of text.matchAll(pattern)) {
    const at = m.index ?? 0;
    if (at > last) out.push(text.slice(last, at));
    const token = m[0];
    const k = `${key}-${i++}`;
    if (token.startsWith("**")) out.push(<strong key={k}>{token.slice(2, -2)}</strong>);
    else if (token.startsWith("`"))
      out.push(
        <code key={k} className="rounded bg-secondary px-1.5 py-0.5 font-mono text-[0.9em]">
          {token.slice(1, -1)}
        </code>,
      );
    else if (token.startsWith("[")) {
      const [, label = "", href = ""] = /\[([^\]]+)\]\(([^)]+)\)/.exec(token) ?? [];
      out.push(
        <a
          key={k}
          href={/^https?:\/\//.test(href) ? href : undefined}
          target="_blank"
          rel="noreferrer"
          className="text-primary underline"
        >
          {label}
        </a>,
      );
    } else out.push(<em key={k}>{token.slice(1, -1)}</em>);
    last = at + token.length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

export function renderMarkdown(source: string): ReactNode {
  const lines = source.split("\n");
  const blocks: ReactNode[] = [];
  let list: string[] = [];
  let ordered = false;
  let code: string[] | null = null;
  const flush = () => {
    if (!list.length) return;
    const items = list.map((l, i) => <li key={i}>{inline(l, `li${blocks.length}-${i}`)}</li>);
    blocks.push(
      ordered ? (
        <ol key={`l${blocks.length}`} className="my-2 list-decimal pl-6">
          {items}
        </ol>
      ) : (
        <ul key={`l${blocks.length}`} className="my-2 list-disc pl-6">
          {items}
        </ul>
      ),
    );
    list = [];
  };
  lines.forEach((line, n) => {
    if (line.startsWith("```")) {
      if (code) {
        blocks.push(
          <pre
            key={`c${n}`}
            className="my-3 overflow-auto rounded-lg bg-secondary p-3 font-mono text-sm"
          >
            {code.join("\n")}
          </pre>,
        );
        code = null;
      } else {
        flush();
        code = [];
      }
      return;
    }
    if (code) return void code.push(line);
    const heading = /^(#{1,4})\s+(.*)$/.exec(line);
    const bullet = /^\s*[-*]\s+(.*)$/.exec(line);
    const number = /^\s*\d+\.\s+(.*)$/.exec(line);
    if (bullet || number) {
      const isOrdered = !bullet;
      if (list.length && ordered !== isOrdered) flush();
      ordered = isOrdered;
      list.push((bullet ?? number)?.[1] ?? "");
      return;
    }
    flush();
    if (heading) {
      const level = heading[1]?.length ?? 1;
      const cls = ["text-2xl", "text-xl", "text-lg", "text-base"][level - 1] ?? "text-base";
      blocks.push(
        <p key={n} role="heading" aria-level={level} className={`mb-2 mt-4 font-bold ${cls}`}>
          {inline(heading[2] ?? "", `h${n}`)}
        </p>,
      );
    } else if (/^---+$/.test(line.trim()))
      blocks.push(<hr key={n} className="my-4 border-border" />);
    else if (line.startsWith(">"))
      blocks.push(
        <blockquote
          key={n}
          className="my-2 border-l-4 border-primary/60 pl-3 text-muted-foreground"
        >
          {inline(line.slice(1).trim(), `q${n}`)}
        </blockquote>,
      );
    else if (line.trim())
      blocks.push(
        <p key={n} className="my-2 leading-relaxed">
          {inline(line, `p${n}`)}
        </p>,
      );
  });
  flush();
  return blocks;
}
