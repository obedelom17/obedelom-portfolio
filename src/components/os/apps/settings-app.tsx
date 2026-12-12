import { useApp } from "@/lib/app-context";
import { WALLPAPERS, useOs, type Wallpaper } from "@/lib/os";
import { WallpaperLayer } from "../wallpaper";

const row = "flex items-center justify-between gap-4 border-b border-border py-5";
const seg = (active: boolean) =>
  `label-mono rounded-full px-4 py-2 font-semibold transition-colors ${active ? "bg-primary text-primary-foreground" : "border border-border bg-card hover:border-primary hover:text-primary"}`;

export function SettingsApp() {
  const { t, lang, toggleLang, sound, toggleSound } = useApp();
  const os = useOs();
  const s = t.os.settings;
  return (
    <div className="p-6">
      <div className={row}>
        <div>
          <p className="font-semibold">{s.language}</p>
          <p className="text-sm text-muted-foreground">{s.languageHint}</p>
        </div>
        <div className="flex gap-2">
          {(["fr", "en"] as const).map((l) => (
            <button
              key={l}
              type="button"
              aria-pressed={lang === l}
              onClick={() => lang !== l && toggleLang()}
              className={seg(lang === l)}
            >
              {l.toUpperCase()}
            </button>
          ))}
        </div>
      </div>
      <div className={row}>
        <div>
          <p className="font-semibold">{s.sound}</p>
          <p className="text-sm text-muted-foreground">{s.soundHint}</p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            aria-pressed={sound}
            onClick={() => !sound && toggleSound()}
            className={seg(sound)}
          >
            {s.on}
          </button>
          <button
            type="button"
            aria-pressed={!sound}
            onClick={() => sound && toggleSound()}
            className={seg(!sound)}
          >
            {s.off}
          </button>
        </div>
      </div>
      <div className="border-b border-border py-5">
        <p className="font-semibold">{s.wallpaper}</p>
        <div className="mt-4 grid grid-cols-3 gap-3">
          {WALLPAPERS.map((w: Wallpaper) => (
            <button
              key={w}
              type="button"
              aria-pressed={os.wallpaper === w}
              onClick={() => os.setWallpaper(w)}
              className={`group text-left`}
            >
              <span
                className={`relative block aspect-[16/10] overflow-hidden rounded-xl border-2 transition-colors ${os.wallpaper === w ? "border-primary" : "border-border group-hover:border-primary/60"}`}
              >
                <WallpaperLayer kind={w} preview />
              </span>
              <span className="label-mono mt-2 block text-muted-foreground">
                {s.wallpapers[w] ?? w}
              </span>
            </button>
          ))}
        </div>
      </div>
      <div className={row}>
        <p className="font-semibold">{s.windows}</p>
        <button type="button" onClick={os.closeAll} className={seg(false)}>
          {s.closeAll}
        </button>
      </div>
      <div className="py-5">
        <p className="font-semibold">{s.shortcuts}</p>
        <ul className="mt-3">
          {s.shortcutList.map((k) => (
            <li key={k.keys} className="flex items-center justify-between gap-4 py-2 text-sm">
              <span className="text-muted-foreground">{k.label}</span>
              <kbd className="label-mono rounded-md border border-border bg-card px-2 py-1">
                {k.keys}
              </kbd>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
