import type { Wallpaper } from "@/lib/os";

const grid =
  "pointer-events-none absolute inset-0 bg-grid opacity-30 [mask-image:radial-gradient(ellipse_at_50%_40%,black,transparent_75%)]";

/** The desktop background; `preview` renders a miniature for the settings window. */
export function WallpaperLayer({ kind, preview = false }: { kind: Wallpaper; preview?: boolean }) {
  const blob = (cls: string, delay: string) => (
    <span
      aria-hidden
      className={`absolute rounded-full blur-3xl ${preview ? "" : "animate-drift"} ${cls}`}
      style={{ animationDelay: delay }}
    />
  );
  return (
    <div className={`${preview ? "absolute" : "fixed"} inset-0 overflow-hidden`} aria-hidden>
      {kind === "forest" && (
        <>
          <div
            className="absolute inset-0"
            style={{
              background:
                "radial-gradient(90% 70% at 12% 8%, oklch(0.46 0.12 150 / 0.9), transparent 60%), radial-gradient(80% 60% at 92% 92%, oklch(0.38 0.1 165 / 0.85), transparent 58%), oklch(0.2 0.045 155)",
            }}
          />
          <div className={grid} />
        </>
      )}
      {kind === "paper" && (
        <>
          <div
            className="absolute inset-0"
            style={{
              background:
                "radial-gradient(70% 60% at 85% 10%, oklch(0.88 0.08 140 / 0.7), transparent 60%), radial-gradient(60% 50% at 8% 95%, oklch(0.9 0.06 100 / 0.8), transparent 60%), var(--background)",
            }}
          />
          <div className={grid} />
        </>
      )}
      {kind === "aurora" && (
        <>
          <div className="absolute inset-0" style={{ background: "oklch(0.18 0.04 160)" }} />
          {blob("-left-[10%] top-[5%] h-[55%] w-[45%] bg-primary/70", "0s")}
          {blob("right-[-5%] top-[30%] h-[55%] w-[40%] bg-violet/55", "-6s")}
          {blob("bottom-[-10%] left-[25%] h-[50%] w-[45%] bg-ember/45", "-12s")}
          <div className={grid} />
        </>
      )}
      {!preview && (
        <p className="pointer-events-none absolute inset-x-0 bottom-[12%] select-none text-center font-display text-[13vw] font-black uppercase leading-none tracking-[-0.04em] text-[var(--desk-fg)] opacity-[0.06]">
          Obed
        </p>
      )}
    </div>
  );
}
