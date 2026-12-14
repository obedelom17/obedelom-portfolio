import {
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSnow,
  CloudSun,
  Droplets,
  MapPin,
  Moon,
  Search,
  Sun,
  Thermometer,
  Wind,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { useT } from "@/lib/i18n-os";
import { createStore } from "@/lib/store";

type Place = { name: string; lat: number; lon: number };
type Forecast = {
  current: {
    temperature_2m: number;
    apparent_temperature: number;
    relative_humidity_2m: number;
    weather_code: number;
    wind_speed_10m: number;
    is_day: number;
  };
  hourly: { time: string[]; temperature_2m: number[]; weather_code: number[] };
  daily: {
    time: string[];
    weather_code: number[];
    temperature_2m_max: number[];
    temperature_2m_min: number[];
    precipitation_probability_max: number[];
  };
};

const placeStore = createStore<Place>("os.weather.place", {
  name: "Lome",
  lat: 6.1319,
  lon: 1.2228,
});

function describe(
  code: number,
  day: boolean,
): { icon: LucideIcon; fr: string; en: string; gradient: string } {
  if (code === 0)
    return {
      icon: day ? Sun : Moon,
      fr: "Degage",
      en: "Clear",
      gradient: day ? "from-sky-400 to-blue-600" : "from-indigo-900 to-slate-900",
    };
  if (code <= 2)
    return {
      icon: CloudSun,
      fr: "Partiellement nuageux",
      en: "Partly cloudy",
      gradient: day ? "from-sky-400 to-slate-500" : "from-slate-800 to-slate-950",
    };
  if (code === 3)
    return { icon: Cloud, fr: "Couvert", en: "Overcast", gradient: "from-slate-400 to-slate-600" };
  if (code <= 48)
    return { icon: CloudFog, fr: "Brouillard", en: "Fog", gradient: "from-slate-400 to-slate-500" };
  if (code <= 57)
    return {
      icon: CloudDrizzle,
      fr: "Bruine",
      en: "Drizzle",
      gradient: "from-slate-500 to-sky-700",
    };
  if (code <= 67 || (code >= 80 && code <= 82))
    return { icon: CloudRain, fr: "Pluie", en: "Rain", gradient: "from-slate-600 to-blue-800" };
  if (code <= 77 || code === 85 || code === 86)
    return { icon: CloudSnow, fr: "Neige", en: "Snow", gradient: "from-slate-300 to-sky-500" };
  return {
    icon: CloudLightning,
    fr: "Orage",
    en: "Thunderstorm",
    gradient: "from-slate-700 to-purple-900",
  };
}

export function WeatherApp() {
  const t = useT();
  const place = placeStore.use();
  const [data, setData] = useState<Forecast | null>(null);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [found, setFound] = useState<Place[]>([]);

  useEffect(() => {
    const ctl = new AbortController();
    setError("");
    fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${place.lat}&longitude=${place.lon}&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m,is_day&hourly=temperature_2m,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=7`,
      { signal: ctl.signal },
    )
      .then((r) => r.json() as Promise<Forecast>)
      .then(setData)
      .catch(
        (e: unknown) =>
          !(e instanceof DOMException) &&
          setError(
            t(
              "Impossible de charger la meteo. Verifie ta connexion.",
              "Could not load the forecast. Check your connection.",
            ),
          ),
      );
    return () => ctl.abort();
  }, [place.lat, place.lon, t]);

  const search = async (e: FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    try {
      const res = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=5&language=fr`,
      );
      const json = (await res.json()) as {
        results?: { name: string; country?: string; latitude: number; longitude: number }[];
      };
      setFound(
        (json.results ?? []).map((r) => ({
          name: `${r.name}${r.country ? `, ${r.country}` : ""}`,
          lat: r.latitude,
          lon: r.longitude,
        })),
      );
    } catch {
      setError(t("Recherche impossible hors ligne.", "Search is unavailable offline."));
    }
  };

  const cur = data?.current;
  const d = cur ? describe(cur.weather_code, cur.is_day === 1) : null;
  const Icon = d?.icon ?? Sun;
  const nowIndex = data
    ? Math.max(
        0,
        data.hourly.time.findIndex((x) => new Date(x) >= new Date()),
      )
    : 0;
  const dayName = (iso: string) =>
    new Intl.DateTimeFormat(t("fr-FR", "en-GB"), { weekday: "short" }).format(
      new Date(`${iso}T12:00:00`),
    );

  return (
    <div
      className={`flex h-full flex-col bg-gradient-to-b ${d?.gradient ?? "from-sky-500 to-blue-700"} text-white transition-colors duration-700`}
    >
      <form onSubmit={search} className="relative z-10 flex items-center gap-2 p-3">
        <label className="flex flex-1 items-center gap-2 rounded-full bg-white/20 px-3 py-2 backdrop-blur">
          <Search className="h-4 w-4" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("Rechercher une ville", "Search a city")}
            aria-label={t("Rechercher une ville", "Search a city")}
            className="w-full bg-transparent text-sm outline-hidden placeholder:text-white/70"
          />
        </label>
        {found.length > 0 && (
          <ul className="absolute left-3 right-3 top-14 overflow-hidden rounded-2xl bg-slate-900/95 shadow-lift">
            {found.map((f) => (
              <li key={`${f.lat}${f.lon}`}>
                <button
                  type="button"
                  onClick={() => {
                    placeStore.set(f);
                    setFound([]);
                    setQuery("");
                  }}
                  className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-sm hover:bg-white/10"
                >
                  <MapPin className="h-4 w-4" />
                  {f.name}
                </button>
              </li>
            ))}
          </ul>
        )}
      </form>
      {error && <p className="px-4 text-sm">{error}</p>}
      {!data && !error && (
        <p className="p-8 text-center text-white/80">{t("Chargement...", "Loading...")}</p>
      )}
      {data && cur && d && (
        <div className="min-h-0 flex-1 overflow-auto px-4 pb-4">
          <div className="flex flex-col items-center py-4 text-center">
            <p className="flex items-center gap-1.5 text-lg font-semibold">
              <MapPin className="h-4 w-4" />
              {place.name}
            </p>
            <Icon className="my-3 h-20 w-20 drop-shadow-lg" strokeWidth={1.4} />
            <p className="text-7xl font-extralight tabular-nums">
              {Math.round(cur.temperature_2m)}°
            </p>
            <p className="text-lg">{t(d.fr, d.en)}</p>
            <p className="text-sm text-white/80">
              {t("Max", "H")} {Math.round(data.daily.temperature_2m_max[0] ?? 0)}° - {t("Min", "L")}{" "}
              {Math.round(data.daily.temperature_2m_min[0] ?? 0)}°
            </p>
          </div>
          <div className="grid grid-cols-3 gap-2 text-center">
            {[
              [
                Thermometer,
                t("Ressenti", "Feels like"),
                `${Math.round(cur.apparent_temperature)}°`,
              ],
              [Droplets, t("Humidite", "Humidity"), `${cur.relative_humidity_2m}%`],
              [Wind, t("Vent", "Wind"), `${Math.round(cur.wind_speed_10m)} km/h`],
            ].map(([I, label, value]) => {
              const Ic = I as LucideIcon;
              return (
                <div key={String(label)} className="rounded-2xl bg-white/15 p-3 backdrop-blur">
                  <Ic className="mx-auto h-4 w-4" />
                  <p className="mt-1 text-lg font-semibold">{String(value)}</p>
                  <p className="text-xs text-white/75">{String(label)}</p>
                </div>
              );
            })}
          </div>
          <div className="mt-3 rounded-2xl bg-white/15 p-3 backdrop-blur">
            <p className="label-mono mb-2 text-white/75">{t("Prochaines heures", "Next hours")}</p>
            <ul className="flex gap-4 overflow-x-auto pb-1">
              {data.hourly.time.slice(nowIndex, nowIndex + 24).map((time, i) => {
                const hi = describe(data.hourly.weather_code[nowIndex + i] ?? 0, true).icon;
                const H = hi;
                return (
                  <li key={time} className="flex shrink-0 flex-col items-center gap-1 text-sm">
                    <span className="text-xs text-white/75">{new Date(time).getHours()}h</span>
                    <H className="h-5 w-5" />
                    <span className="font-semibold tabular-nums">
                      {Math.round(data.hourly.temperature_2m[nowIndex + i] ?? 0)}°
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
          <ul className="mt-3 rounded-2xl bg-white/15 p-3 backdrop-blur">
            {data.daily.time.map((day, i) => {
              const DI = describe(data.daily.weather_code[i] ?? 0, true).icon;
              return (
                <li
                  key={day}
                  className="flex items-center gap-3 border-b border-white/15 py-2 last:border-0"
                >
                  <span className="w-12 text-sm font-semibold capitalize">
                    {i === 0 ? t("Auj.", "Today") : dayName(day)}
                  </span>
                  <DI className="h-5 w-5" />
                  <span className="flex-1 text-xs text-sky-100">
                    {data.daily.precipitation_probability_max[i] ?? 0}%
                  </span>
                  <span className="text-sm tabular-nums text-white/75">
                    {Math.round(data.daily.temperature_2m_min[i] ?? 0)}°
                  </span>
                  <span className="w-8 text-right text-sm font-semibold tabular-nums">
                    {Math.round(data.daily.temperature_2m_max[i] ?? 0)}°
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
