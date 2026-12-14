import { appFor } from "@/lib/apps-meta";

/** A rounded app tile with the app's gradient, used by the dock, launchpad, desktop and store. */
export function AppIcon({
  id,
  size = 48,
  className = "",
}: {
  id: string;
  size?: number;
  className?: string;
}) {
  const meta = appFor(id);
  const Icon = meta.icon;
  return (
    <span
      style={{
        width: size,
        height: size,
        background: `linear-gradient(145deg, ${meta.from}, ${meta.to})`,
        borderRadius: size * 0.26,
      }}
      className={`relative flex shrink-0 items-center justify-center text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.35),0_6px_16px_-6px_rgb(0_0_0/0.5)] ${className}`}
    >
      <span
        aria-hidden
        style={{ borderRadius: size * 0.26 }}
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/25 to-transparent"
      />
      <Icon
        style={{ width: size * 0.52, height: size * 0.52 }}
        strokeWidth={1.8}
        className="relative drop-shadow"
      />
    </span>
  );
}
