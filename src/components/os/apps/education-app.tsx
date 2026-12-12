import { ArrowUpRight } from "lucide-react";
import { useApp } from "@/lib/app-context";
import { IAI } from "@/lib/content";

const linkClass =
  "group inline-flex items-center gap-2 border-b border-primary pb-1 font-semibold text-primary";

export function EducationApp() {
  const { t } = useApp();
  const f = t.formation;
  return (
    <div className="grid gap-8 p-5 @3xl:grid-cols-2 @3xl:gap-12 @3xl:p-8">
      <div>
        <figure>
          <img
            src={IAI.image}
            alt={f.caption}
            className="aspect-[4/3] w-full rounded-2xl object-cover"
          />
          <figcaption className="label-mono mt-3 text-muted-foreground">{f.caption}</figcaption>
        </figure>
        <div className="mt-5 flex items-center gap-5">
          <span className="flex h-16 w-20 items-center justify-center rounded-xl bg-chip p-2">
            <img src={IAI.logo} alt={f.logoAlt} className="max-h-full w-auto" />
          </span>
          <a href={IAI.site} target="_blank" rel="noreferrer" className={linkClass}>
            {f.site}
            <ArrowUpRight className="h-4 w-4 transition-transform group-hover:rotate-45" />
          </a>
        </div>
      </div>
      <div>
        <h2 className="font-display text-2xl font-black uppercase leading-tight">{f.title}</h2>
        <p className="mt-4 text-muted-foreground">{f.intro}</p>
        <dl className="mt-6 grid grid-cols-3 gap-4 border-y border-border py-6">
          {f.stats.map((s) => (
            <div key={s.label} className="flex flex-col-reverse">
              <dt className="label-mono mt-2 text-muted-foreground">{s.label}</dt>
              <dd className="font-display text-2xl font-black text-primary @3xl:text-3xl">
                {s.value}
              </dd>
            </div>
          ))}
        </dl>
        <h3 className="label-mono mt-8 text-primary">{f.diplomasTitle}</h3>
        <ul className="mt-2">
          {f.diplomas.map((d, i) => (
            <li
              key={d.title}
              className="grid grid-cols-[auto_minmax(0,1fr)] gap-4 border-b border-border py-4"
            >
              <span className="label-mono pt-1 text-muted-foreground">
                {String(i + 1).padStart(2, "0")}
              </span>
              <div>
                <p className="font-display text-sm font-extrabold uppercase leading-tight">
                  {d.title}
                </p>
                <p className="mt-1 text-sm text-muted-foreground">{d.text}</p>
              </div>
            </li>
          ))}
        </ul>
        <div className="mt-8 rounded-2xl border border-primary/40 bg-primary/5 p-5">
          <h3 className="label-mono text-primary">{f.mineTitle}</h3>
          <p className="mt-2 font-accent text-xl font-medium leading-snug tracking-tight">
            {f.mine}
          </p>
        </div>
      </div>
    </div>
  );
}
