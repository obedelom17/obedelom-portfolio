import { useCallback, useEffect, useState } from "react";
import { useApp } from "./app-context";
import { useSettings } from "./settings";

/** Picks the French or English text for the OS chrome and apps: `t("Fichiers", "Files")`. */
export function useT() {
  const { lang } = useApp();
  return useCallback((fr: string, en: string) => (lang === "fr" ? fr : en), [lang]);
}

/** Re-renders every `ms` with the current date; null before mount so the server and client agree. */
export function useNow(ms = 1000): Date | null {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const id = window.setInterval(() => setNow(new Date()), ms);
    return () => window.clearInterval(id);
  }, [ms]);
  return now;
}

export function useClockFormat() {
  const { lang } = useApp();
  const s = useSettings();
  const locale = lang === "fr" ? "fr-FR" : "en-GB";
  const tz = s.timezone;
  return {
    time: (d: Date) =>
      new Intl.DateTimeFormat(locale, {
        hour: "2-digit",
        minute: "2-digit",
        second: s.seconds ? "2-digit" : undefined,
        hour12: !s.clock24,
        timeZone: tz,
      }).format(d),
    date: (d: Date, long = false) =>
      new Intl.DateTimeFormat(
        locale,
        long
          ? { weekday: "long", day: "numeric", month: "long", timeZone: tz }
          : { weekday: "short", day: "numeric", month: "short", timeZone: tz },
      ).format(d),
    locale,
  };
}
