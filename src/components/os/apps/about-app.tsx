import { ArrowUpRight, Download } from "lucide-react";
import { useApp } from "@/lib/app-context";
import { CV_URL, FIRST_YEAR } from "@/lib/content";
import { useOs } from "@/lib/os";
import { usePortfolio } from "@/hooks/use-portfolio";
import { play } from "@/lib/sound";

export function AboutApp() {
  const { t } = useApp();
  const os = useOs();
  const { projects, certifications } = usePortfolio();
  const stats = [
    { value: projects.length, label: t.hero.stats.projects },
    { value: certifications.length, label: t.hero.stats.certifications },
    { value: FIRST_YEAR, label: t.hero.stats.since },
  ];
  return (
    <div className="p-6 @2xl:p-10">
      <p className="label-mono flex items-center gap-2 text-foreground">
        <span className="relative flex h-2 w-2">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-70" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-primary" />
        </span>
        {t.hero.available}
      </p>
      <h1 className="mt-5 font-display font-black uppercase leading-[0.9] tracking-[-0.03em]">
        <span className="block text-4xl text-primary @2xl:text-6xl">AGBEBAVI</span>
        <span className="block text-4xl @2xl:text-6xl">Elom Obed</span>
      </h1>
      <p className="label-mono mt-4 text-muted-foreground">{t.hero.kicker}</p>
      <p className="mt-6 max-w-2xl font-accent text-2xl font-medium leading-tight tracking-tight @2xl:text-3xl">
        {t.hero.title}
      </p>
      <ul className="mt-5 flex flex-wrap gap-2">
        {t.hero.roles.map((role) => (
          <li key={role} className="label-mono rounded-full border border-border bg-card px-3 py-2">
            {role}
          </li>
        ))}
      </ul>
      <p className="mt-6 max-w-2xl text-base text-muted-foreground">{t.about.text}</p>
      <div className="mt-7 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => {
            play("pop");
            os.open("projects");
          }}
          className="group flex items-center gap-3 rounded-full bg-primary py-1.5 pl-5 pr-1.5 font-semibold text-primary-foreground"
        >
          {t.os.about.cta}
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary-foreground text-primary transition-transform group-hover:rotate-45">
            <ArrowUpRight className="h-4 w-4" />
          </span>
        </button>
        <button
          type="button"
          onClick={() => os.open("contact")}
          className="rounded-full border border-border bg-card px-5 py-3 font-semibold hover:border-primary hover:text-primary"
        >
          {t.hero.contact}
        </button>
        <a
          href={CV_URL}
          target="_blank"
          rel="noreferrer"
          className="flex items-center gap-2 rounded-full border border-border bg-card px-5 py-3 font-semibold hover:border-primary hover:text-primary"
        >
          <Download className="h-4 w-4" />
          {t.nav.cv}
        </a>
      </div>
      <dl className="mt-9 grid grid-cols-3 gap-4 border-y border-border py-6 @2xl:max-w-xl">
        {stats.map((s) => (
          <div key={s.label} className="flex flex-col-reverse">
            <dt className="label-mono mt-1 text-muted-foreground">{s.label}</dt>
            <dd className="font-display text-3xl font-extrabold tabular-nums @2xl:text-4xl">
              {s.value}
            </dd>
          </div>
        ))}
      </dl>
      <div className="mt-8 grid gap-4 @2xl:grid-cols-3">
        {t.about.facts.map((fact, i) => (
          <div key={fact.title} className="rounded-2xl border border-border bg-card p-5">
            <span className="font-display text-3xl font-black text-stroke">
              {String(i + 1).padStart(2, "0")}
            </span>
            <h3 className="mt-4 font-display text-xs font-extrabold uppercase">{fact.title}</h3>
            <p className="mt-2 text-sm text-muted-foreground">{fact.text}</p>
          </div>
        ))}
      </div>
      <button
        type="button"
        onClick={() => os.open("terminal")}
        className="label-mono mt-8 text-muted-foreground hover:text-primary"
      >
        {t.os.about.terminalHint} →
      </button>
    </div>
  );
}
