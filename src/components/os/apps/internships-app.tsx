import { ArrowUpRight } from "lucide-react";
import { useState } from "react";
import { useApp } from "@/lib/app-context";
import { usePortfolio } from "@/hooks/use-portfolio";

export function InternshipsApp() {
  const { t, tr, lang } = useApp();
  const i = t.internships;
  const { internships } = usePortfolio();
  const [index, setIndex] = useState(0);
  const it = internships[index];
  if (!it) return null;
  return (
    <div className="flex h-full flex-col">
      {internships.length > 1 && (
        <div className="flex gap-2 overflow-x-auto border-b border-border bg-card/60 px-4 py-3">
          {internships.map((x, n) => (
            <button
              key={x.id}
              type="button"
              onClick={() => setIndex(n)}
              className={`label-mono whitespace-nowrap rounded-full border px-3 py-2 ${n === index ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card hover:border-primary hover:text-primary"}`}
            >
              {x.company}
            </button>
          ))}
        </div>
      )}
      <div className="grid flex-1 content-start gap-8 overflow-auto p-5 @3xl:grid-cols-2 @3xl:gap-12 @3xl:p-8">
        <div>
          {it.image && (
            <figure>
              <img
                src={it.image}
                alt={it.company}
                className="aspect-[3/2] w-full rounded-2xl object-cover"
              />
              <figcaption className="label-mono mt-3 text-muted-foreground">
                {[it.company, tr(it.companyNote) && `(${tr(it.companyNote)})`, tr(it.location)]
                  .filter(Boolean)
                  .join(" · ")}
              </figcaption>
            </figure>
          )}
          <div className="mt-5 flex items-center gap-5">
            {it.logo && (
              <span className="flex h-16 w-20 items-center justify-center rounded-xl bg-chip p-2">
                <img
                  src={it.logo}
                  alt={`${i.logoAlt} ${it.company}`}
                  className="max-h-full w-auto"
                />
              </span>
            )}
            {it.website && (
              <a
                href={it.website}
                target="_blank"
                rel="noreferrer"
                className="group inline-flex items-center gap-2 border-b border-primary pb-1 font-semibold text-primary"
              >
                {i.site}
                <ArrowUpRight className="h-4 w-4 transition-transform group-hover:rotate-45" />
              </a>
            )}
          </div>
        </div>
        <div>
          <h2 className="font-display text-2xl font-black uppercase leading-tight">{it.company}</h2>
          <p className="label-mono mt-2 text-muted-foreground">{tr(it.companyNote)}</p>
          <p className="mt-3 font-accent text-2xl font-medium tracking-tight text-primary">
            {tr(it.role)}
          </p>
          <p className="mt-4 text-muted-foreground">{tr(it.description)}</p>
          <dl className="mt-6 grid grid-cols-3 gap-4 border-y border-border py-5">
            {[
              { label: i.period, value: tr(it.period) },
              { label: i.duration, value: tr(it.duration) },
              { label: i.location, value: tr(it.location) },
            ].map((row) => (
              <div key={row.label} className="flex min-w-0 flex-col-reverse">
                <dt className="label-mono mt-1 text-muted-foreground">{row.label}</dt>
                <dd className="font-display text-sm font-extrabold uppercase">{row.value}</dd>
              </div>
            ))}
          </dl>
          <h3 className="label-mono mt-8 text-primary">{i.missionsTitle}</h3>
          <ul className="mt-2">
            {it.missions[lang].map((m, n) => (
              <li
                key={m}
                className="grid grid-cols-[auto_minmax(0,1fr)] gap-4 border-b border-border py-3 text-sm"
              >
                <span className="label-mono pt-0.5 text-primary">
                  {String(n + 1).padStart(2, "0")}
                </span>
                <span>{m}</span>
              </li>
            ))}
          </ul>
          <h3 className="label-mono mt-8 text-primary">{i.stackTitle}</h3>
          <ul className="mt-3 flex flex-wrap gap-2">
            {it.stack.map((s) => (
              <li key={s} className="rounded-full border border-border bg-card px-3 py-1.5 text-sm">
                {s}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
