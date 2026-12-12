import { ArrowLeft, ArrowRight, ArrowUpRight, Github } from "lucide-react";
import { useEffect, useState } from "react";
import { useApp } from "@/lib/app-context";
import { useOs } from "@/lib/os";
import { usePortfolio } from "@/hooks/use-portfolio";
import { play } from "@/lib/sound";
import { statusColor } from "./projects-app";

export function ProjectApp({ windowId, projectId }: { windowId: string; projectId: string }) {
  const { t, tr, lang } = useApp();
  const os = useOs();
  const { projects } = usePortfolio();
  const index = projects.findIndex((p) => p.id === projectId);
  const project = projects[index];
  const [shot, setShot] = useState(0);
  useEffect(() => setShot(0), [projectId]);
  if (!project) return null;

  const go = (dir: 1 | -1) => {
    const next = projects[(index + dir + projects.length) % projects.length];
    if (!next) return;
    play("tick");
    // The window keeps its place; only its content and title change.
    os.setProps(windowId, { projectId: next.id });
  };

  return (
    <div className="p-5 @3xl:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="label-mono text-muted-foreground">
          {String(index + 1).padStart(2, "0")} / {String(projects.length).padStart(2, "0")}
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => go(-1)}
            aria-label={t.projects.prev}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-border bg-card hover:border-primary hover:text-primary"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => go(1)}
            aria-label={t.projects.next}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-border bg-card hover:border-primary hover:text-primary"
          >
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap items-end justify-between gap-3">
        <h2 className="font-display text-3xl font-black uppercase leading-none @3xl:text-5xl">
          {project.title}
        </h2>
        <span
          className={`label-mono rounded-full px-3 py-1.5 font-semibold ${statusColor[project.status]}`}
        >
          {t.status[project.status]}
        </span>
      </div>
      <div className="mt-6 grid gap-8 @3xl:grid-cols-12">
        <div className="@3xl:col-span-7">
          <div className="overflow-hidden rounded-xl border border-border bg-card">
            <img
              src={project.images[shot] ?? project.images[0] ?? ""}
              alt={`${project.title} — ${t.projects.image} ${shot + 1}`}
              className="w-full"
            />
          </div>
          {project.images.length > 1 && (
            <div className="mt-3 grid grid-cols-4 gap-2 @xl:grid-cols-6">
              {project.images.map((src, i) => (
                <button
                  key={src}
                  type="button"
                  onClick={() => setShot(i)}
                  aria-label={`${t.projects.image} ${i + 1}`}
                  aria-pressed={i === shot}
                  className={`overflow-hidden rounded-lg border-2 transition-all ${i === shot ? "border-primary" : "border-transparent opacity-60 hover:opacity-100"}`}
                >
                  <img
                    src={src}
                    alt=""
                    loading="lazy"
                    className="aspect-video w-full object-cover object-top"
                  />
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="@3xl:col-span-5">
          <p className="font-accent text-xl font-medium leading-snug tracking-tight">
            {tr(project.description)}
          </p>
          <h3 className="label-mono mt-6 text-primary">{t.projects.features}</h3>
          <ul className="mt-2">
            {project.features[lang].map((f) => (
              <li
                key={f}
                className="flex gap-3 border-b border-border py-2.5 text-sm text-muted-foreground"
              >
                <span className="text-primary">+</span>
                <span>{f}</span>
              </li>
            ))}
          </ul>
          <h3 className="label-mono mt-6 text-primary">{t.projects.stack}</h3>
          <ul className="mt-2 flex flex-wrap gap-2">
            {project.stack.map((s) => (
              <li key={s} className="rounded-full border border-border bg-card px-3 py-1.5 text-sm">
                {s}
              </li>
            ))}
          </ul>
          <div className="mt-6 flex flex-wrap gap-3">
            {project.demo && (
              <a
                href={project.demo}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-2 rounded-full bg-primary px-5 py-3 font-semibold text-primary-foreground"
              >
                {t.projects.demo}
                <ArrowUpRight className="h-4 w-4" />
              </a>
            )}
            {project.code && (
              <a
                href={project.code}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-2 rounded-full border border-border bg-card px-5 py-3 font-semibold hover:border-primary hover:text-primary"
              >
                <Github className="h-4 w-4" />
                {t.projects.code}
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
