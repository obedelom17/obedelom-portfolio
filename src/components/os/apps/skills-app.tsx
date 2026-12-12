import { useEffect, useRef } from "react";
import { useApp } from "@/lib/app-context";
import { skillGroups } from "@/lib/content";
import { play } from "@/lib/sound";

const techs = skillGroups.flatMap((g) => g.items);
type Body = { x: number; y: number; vx: number; vy: number; r: number; a: number };

/** A pit of tech logos with real gravity: grab one, throw it, watch the others scatter. */
function TechPit() {
  const { t } = useApp();
  const box = useRef<HTMLDivElement>(null);
  const els = useRef<(HTMLDivElement | null)[]>([]);
  const shake = useRef<() => void>(() => {});

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    el.dataset["physics"] = "on";
    let w = el.clientWidth;
    let h = el.clientHeight;
    const radius = w < 640 ? 30 : 44;
    const bodies: Body[] = techs.map((_, i) => ({
      x: radius + ((i * 97) % Math.max(1, w - radius * 2)),
      y: -radius - i * 40,
      vx: ((i % 5) - 2) * 0.8,
      vy: 0,
      r: radius,
      a: 0,
    }));
    els.current.forEach((node) => {
      if (node) {
        node.style.width = `${radius * 2}px`;
        node.style.height = `${radius * 2}px`;
      }
    });
    let dragged = -1;
    const pointer = { x: 0, y: 0 };
    let visible = false;
    let raf = 0;

    const step = () => {
      for (let i = 0; i < bodies.length; i++) {
        const b = bodies[i];
        if (!b) continue;
        if (i === dragged) {
          b.vx = (pointer.x - b.x) * 0.35;
          b.vy = (pointer.y - b.y) * 0.35;
        } else {
          b.vy += 0.5;
          b.vx *= 0.992;
        }
        b.x += b.vx;
        b.y += b.vy;
        b.a += b.vx * 0.9;
        if (b.x < b.r) {
          b.x = b.r;
          b.vx = Math.abs(b.vx) * 0.6;
        }
        if (b.x > w - b.r) {
          b.x = w - b.r;
          b.vx = -Math.abs(b.vx) * 0.6;
        }
        if (b.y > h - b.r) {
          b.y = h - b.r;
          b.vy = -Math.abs(b.vy) * 0.45;
          b.vx *= 0.96;
          if (Math.abs(b.vy) < 1) b.vy = 0;
        }
      }
      for (let pass = 0; pass < 3; pass++) {
        for (let i = 0; i < bodies.length; i++) {
          for (let j = i + 1; j < bodies.length; j++) {
            const a = bodies[i];
            const b = bodies[j];
            if (!a || !b) continue;
            const dx = b.x - a.x;
            const dy = b.y - a.y;
            const dist = Math.hypot(dx, dy) || 0.001;
            const overlap = a.r + b.r - dist;
            if (overlap <= 0) continue;
            const nx = dx / dist;
            const ny = dy / dist;
            const wa = i === dragged ? 0 : j === dragged ? 1 : 0.5;
            a.x -= nx * overlap * wa;
            a.y -= ny * overlap * wa;
            b.x += nx * overlap * (1 - wa);
            b.y += ny * overlap * (1 - wa);
            const rel = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
            if (rel < 0) {
              const impulse = -rel * 0.85;
              if (i !== dragged) {
                a.vx -= nx * impulse * 0.5;
                a.vy -= ny * impulse * 0.5;
              }
              if (j !== dragged) {
                b.vx += nx * impulse * 0.5;
                b.vy += ny * impulse * 0.5;
              }
            }
          }
        }
      }
      bodies.forEach((b, i) => {
        // Collisions can push a logo past a wall; put it back inside before drawing.
        b.x = Math.min(w - b.r, Math.max(b.r, b.x));
        b.y = Math.min(h - b.r, b.y);
        const node = els.current[i];
        if (node)
          node.style.transform = `translate3d(${b.x - b.r}px,${b.y - b.r}px,0) rotate(${b.a}deg)`;
      });
    };
    const loop = () => {
      if (visible) step();
      raf = requestAnimationFrame(loop);
    };
    const local = (e: PointerEvent) => {
      const rect = el.getBoundingClientRect();
      pointer.x = e.clientX - rect.left;
      pointer.y = e.clientY - rect.top;
    };
    const down = (e: PointerEvent) => {
      const target =
        e.target instanceof Element ? e.target.closest<HTMLElement>("[data-body]") : null;
      if (!target) return;
      dragged = Number(target.dataset["body"]);
      local(e);
      el.setPointerCapture(e.pointerId);
      play("tick");
    };
    const move = (e: PointerEvent) => {
      if (dragged >= 0) local(e);
    };
    const up = () => {
      dragged = -1;
    };
    const ro = new ResizeObserver(() => {
      w = el.clientWidth;
      h = el.clientHeight;
    });
    ro.observe(el);
    shake.current = () => {
      play("whoosh");
      bodies.forEach((b) => {
        b.vy = -14 - Math.random() * 14;
        b.vx = (Math.random() - 0.5) * 30;
      });
    };
    const io = new IntersectionObserver(([entry]) => {
      visible = entry?.isIntersecting ?? false;
    });
    io.observe(el);
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
      ro.disconnect();
    };
  }, []);

  return (
    <div className="relative">
      <div
        ref={box}
        aria-hidden

        className="group/pit relative flex h-[360px] touch-pan-y select-none flex-wrap content-end gap-3 overflow-hidden rounded-3xl border border-border bg-card bg-grid p-4 data-[physics=on]:block data-[physics=on]:p-0"
      >
        {techs.map((tech, i) => (
          <div
            key={tech.name}
            ref={(node) => {
              els.current[i] = node;
            }}
            data-body={i}
            className="flex h-16 w-16 cursor-grab touch-none items-center justify-center rounded-full bg-chip shadow-lift active:cursor-grabbing group-data-[physics=on]/pit:absolute group-data-[physics=on]/pit:left-0 group-data-[physics=on]/pit:top-0"
          >
            <img
              src={`/tech/${tech.icon}.svg`}
              alt=""
              draggable={false}
              loading="lazy"
              className="pointer-events-none h-1/2 w-1/2"
            />
          </div>
        ))}
      </div>
      <div className="mt-4 flex items-center justify-between gap-4">
        <p className="label-mono text-muted-foreground">{t.skills.playground}</p>
        <button
          type="button"
          onClick={() => shake.current()}
          className="label-mono rounded-full border border-border px-4 py-2 transition-colors hover:border-primary hover:text-primary"
        >
          {t.skills.shake} ↯
        </button>
      </div>
    </div>
  );
}

export function SkillsApp() {
  const { t } = useApp();
  return (
    <div className="grid gap-8 p-5 @3xl:grid-cols-12 @3xl:p-8">
      <div className="@3xl:col-span-7">
        <TechPit />
      </div>
      <ul className="@3xl:col-span-5">
        {skillGroups.map((group) => (
          <li key={group.key} className="border-b border-border py-4 first:pt-0">
            <div className="flex items-center justify-between gap-4">
              <h3 className="font-display text-sm font-extrabold uppercase">
                {t.skills.categories[group.key] ?? group.key}
              </h3>
              <span
                className="flex gap-1"
                role="img"
                aria-label={`${t.skills.level} ${group.level}/5`}
              >
                {Array.from({ length: 5 }, (_, n) => (
                  <span
                    key={n}
                    className={`h-1.5 w-4 rounded-full ${n < group.level ? "bg-primary" : "bg-muted"}`}
                  />
                ))}
              </span>
            </div>
            <ul className="mt-3 flex flex-wrap gap-2">
              {group.items.map((item) => (
                <li
                  key={item.name}
                  className="flex items-center gap-2 rounded-full border border-border bg-card py-1 pl-1 pr-3 text-sm"
                >
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-chip">
                    <img
                      src={`/tech/${item.icon}.svg`}
                      alt=""
                      loading="lazy"
                      className="h-3.5 w-3.5"
                    />
                  </span>
                  {item.name}
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </div>
  );
}
