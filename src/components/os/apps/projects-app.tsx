import { Search } from "lucide-react";
import { useMemo, useState } from "react";
import { useApp } from "@/lib/app-context";
import { useOs } from "@/lib/os";
import type { Project } from "@/lib/portfolio.types";
import { usePortfolio } from "@/hooks/use-portfolio";
import { play } from "@/lib/sound";

export const statusColor: Record<Project["status"], string> = {
  production: "bg-primary text-primary-foreground",
  in_progress: "bg-ember text-primary-foreground",
  completed: "bg-foreground text-background",
  academic: "bg-violet text-primary-foreground",
  security: "bg-destructive text-destructive-foreground",
};

export function ProjectsApp() {
  const { t } = useApp();
  const os = useOs();
  const { projects } = usePortfolio();
  const [filter, setFilter] = useState<Project["status"] | "all">("all");
  const [query, setQuery] = useState("");

  const statuses = useMemo(() => [...new Set(projects.map((p) => p.status))], [projects]);
  const shown = projects.filter(
    (p) =>
      (filter === "all" || p.status === filter) &&
      `${p.title} ${p.stack.join(" ")}`.toLowerCase().includes(query.trim().toLowerCase()),
  );

  const chip = (active: boolean) =>
    `label-mono whitespace-nowrap rounded-full border px-3 py-2 transition-colors ${active ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card hover:border-primary hover:text-primary"}`;

  return (
    <div className="flex h-full flex-col">
      <div className="flex flex-wrap items-center gap-3 border-b border-border bg-card/60 px-4 py-3">
        <div className="flex min-w-0 flex-1 gap-2 overflow-x-auto pb-0.5">
          <button type="button" onClick={() => setFilter("all")} className={chip(filter === "all")}>
            {t.os.projects.all} · {projects.length}
          </button>
          {statuses.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setFilter(s)}
              className={chip(filter === s)}
            >
              {t.status[s]}
            </button>
          ))}
        </div>
        <label className="flex w-full items-center gap-2 rounded-full border border-input bg-background px-3 py-2 @xl:w-60">
          <Search className="h-4 w-4 text-muted-foreground" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.os.projects.search}
            aria-label={t.os.projects.search}
            className="w-full bg-transparent text-sm outline-hidden placeholder:text-muted-foreground/70"
          />
        </label>
      </div>
      {shown.length === 0 ? (
        <p className="p-10 text-center text-muted-foreground">{t.os.projects.empty}</p>
      ) : (
        <ul className="grid flex-1 content-start gap-5 overflow-auto p-5 @lg:grid-cols-2 @3xl:grid-cols-3">
          {shown.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                onClick={() => {
                  play("pop");
                  os.open("project", { projectId: p.id });
                }}
                className="group block w-full text-left"
              >
                <div className="relative aspect-[16/10] overflow-hidden rounded-xl border border-border bg-muted transition-shadow group-hover:shadow-lift">
                  <img
                    src={p.images[0] ?? ""}
                    alt=""
                    loading="lazy"
                    className="h-full w-full object-cover object-top transition-transform duration-700 ease-out group-hover:scale-105"
                  />
                  <span
                    className={`label-mono absolute left-3 top-3 rounded-full px-2.5 py-1 font-semibold ${statusColor[p.status]}`}
                  >
                    {t.status[p.status]}
                  </span>
                </div>
                <p className="mt-3 font-display text-base font-black uppercase leading-tight group-hover:text-primary">
                  {p.title}
                </p>
                <p className="label-mono mt-1 truncate text-muted-foreground">
                  {p.stack.slice(0, 3).join(" · ")}
                </p>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
