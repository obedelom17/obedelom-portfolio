import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { dictionary, type Dictionary, type L, type Lang } from "./content";
import { play, setSoundEnabled } from "./sound";

type AppState = {
  lang: Lang;
  t: Dictionary;
  tr: (value: L) => string;
  toggleLang: () => void;
  sound: boolean;
  toggleSound: () => void;
};

const AppContext = createContext<AppState | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>("fr");
  const [sound, setSound] = useState(false);

  // Saved choices are read after hydration so server and first client render agree.
  useEffect(() => {
    const savedLang = localStorage.getItem("lang");
    if (savedLang === "en" || savedLang === "fr") setLang(savedLang);
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    localStorage.setItem("lang", lang);
  }, [lang]);

  const toggleLang = useCallback(() => {
    setLang((l) => (l === "fr" ? "en" : "fr"));
    play("pop");
  }, []);
  const toggleSound = useCallback(() => {
    setSound((on) => {
      setSoundEnabled(!on);
      if (!on) play("success");
      localStorage.setItem("sound", on ? "off" : "on");
      return !on;
    });
  }, []);

  // A visitor who turned sound on last time gets it back at their first click or key press
  // (browsers refuse audio before a gesture).
  useEffect(() => {
    if (localStorage.getItem("sound") !== "on") return;
    const start = () => {
      setSoundEnabled(true);
      setSound(true);
    };
    window.addEventListener("pointerdown", start, { once: true });
    window.addEventListener("keydown", start, { once: true });
    return () => {
      window.removeEventListener("pointerdown", start);
      window.removeEventListener("keydown", start);
    };
  }, []);

  const value = useMemo<AppState>(
    () => ({ lang, t: dictionary[lang], tr: (v) => v[lang], toggleLang, sound, toggleSound }),
    [lang, sound, toggleLang, toggleSound],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppState {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}
