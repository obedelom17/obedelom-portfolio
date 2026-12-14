import { LocateFixed, Minus, Plus, Search } from "lucide-react";
import { useState, type FormEvent } from "react";
import { useT } from "@/lib/i18n-os";

type Place = { name: string; lat: number; lon: number };

export function MapsApp() {
  const t = useT();
  const [center, setCenter] = useState<Place>({ name: "Lome, Togo", lat: 6.1319, lon: 1.2228 });
  const [zoom, setZoom] = useState(12);
  const [layer, setLayer] = useState<"mapnik" | "cyclemap" | "transportmap">("mapnik");
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Place[]>([]);
  const [message, setMessage] = useState("");

  const dx = 560 / 2 ** zoom;
  const dy = dx * 0.55;
  const src = `https://www.openstreetmap.org/export/embed.html?bbox=${center.lon - dx},${center.lat - dy},${center.lon + dx},${center.lat + dy}&layer=${layer}&marker=${center.lat},${center.lon}`;

  const search = async (e: FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    setMessage(t("Recherche...", "Searching..."));
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&limit=6&q=${encodeURIComponent(query)}`,
      );
      const data = (await res.json()) as { display_name: string; lat: string; lon: string }[];
      setResults(
        data.map((d) => ({ name: d.display_name, lat: Number(d.lat), lon: Number(d.lon) })),
      );
      setMessage(data.length ? "" : t("Aucun lieu trouve.", "No place found."));
    } catch {
      setMessage(t("Recherche impossible hors ligne.", "Search is unavailable offline."));
    }
  };
  const locate = () => {
    if (!navigator.geolocation)
      return setMessage(t("Geolocalisation indisponible.", "Geolocation unavailable."));
    navigator.geolocation.getCurrentPosition(
      (p) => {
        setCenter({
          name: t("Ma position", "My location"),
          lat: p.coords.latitude,
          lon: p.coords.longitude,
        });
        setZoom(15);
      },
      () => setMessage(t("Autorisation de localisation refusee.", "Location permission denied.")),
    );
  };

  return (
    <div className="flex h-full flex-col @2xl:flex-row">
      <aside className="flex max-h-64 shrink-0 flex-col gap-2 border-b border-border bg-card/60 p-3 @2xl:max-h-none @2xl:w-72 @2xl:border-b-0 @2xl:border-r">
        <form onSubmit={search} className="flex gap-2">
          <label className="flex min-w-0 flex-1 items-center gap-2 rounded-lg border border-input bg-background px-2.5 py-2">
            <Search className="h-4 w-4 text-muted-foreground" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t("Rechercher un lieu", "Search a place")}
              aria-label={t("Rechercher un lieu", "Search a place")}
              className="w-full bg-transparent text-sm outline-hidden"
            />
          </label>
        </form>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={locate}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-secondary py-1.5 text-xs font-semibold hover:bg-foreground/15"
          >
            <LocateFixed className="h-3.5 w-3.5" />
            {t("Ma position", "My location")}
          </button>
          <select
            value={layer}
            onChange={(e) => setLayer(e.target.value as typeof layer)}
            aria-label="Layer"
            className="rounded-lg bg-secondary px-2 text-xs font-semibold"
          >
            <option value="mapnik">{t("Standard", "Standard")}</option>
            <option value="cyclemap">{t("Velo", "Cycle")}</option>
            <option value="transportmap">Transport</option>
          </select>
        </div>
        {message && <p className="text-xs text-muted-foreground">{message}</p>}
        <ul className="min-h-0 flex-1 space-y-1 overflow-auto">
          {results.map((r) => (
            <li key={`${r.lat}-${r.lon}`}>
              <button
                type="button"
                onClick={() => {
                  setCenter(r);
                  setZoom(14);
                }}
                className="w-full rounded-lg p-2 text-left text-xs hover:bg-foreground/10"
              >
                {r.name}
              </button>
            </li>
          ))}
        </ul>
      </aside>
      <div className="relative min-h-0 flex-1">
        <iframe key={src} title="Map" src={src} className="h-full w-full border-0 bg-secondary" />
        <div className="glass-strong absolute right-3 top-3 flex flex-col overflow-hidden rounded-xl">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(18, z + 1))}
            aria-label="Zoom in"
            className="p-2.5 hover:bg-foreground/10"
          >
            <Plus className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(2, z - 1))}
            aria-label="Zoom out"
            className="border-t border-border p-2.5 hover:bg-foreground/10"
          >
            <Minus className="h-4 w-4" />
          </button>
        </div>
        <p className="glass-strong absolute bottom-3 left-3 max-w-[70%] truncate rounded-lg px-3 py-1.5 text-xs">
          {center.name}
        </p>
      </div>
    </div>
  );
}
