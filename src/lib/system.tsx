import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { notificationsStore } from "./os-data";
import { settingsStore } from "./settings";
import { uid } from "./store";
import { play } from "./sound";

export type Power = "booting" | "locked" | "on" | "sleeping" | "off" | "restarting";
export type Overlay =
  null | "launchpad" | "spotlight" | "control" | "notifications" | "mission" | "power";
export type Banner = { id: string; title: string; body: string; app: string };

type SystemState = {
  power: Power;
  overlay: Overlay;
  banners: Banner[];
  setOverlay: (o: Overlay) => void;
  toggleOverlay: (o: Exclude<Overlay, null>) => void;
  closeOverlay: () => void;
  bootDone: () => void;
  unlock: () => void;
  lock: () => void;
  sleep: () => void;
  wake: () => void;
  restart: () => void;
  shutdown: () => void;
  powerOn: () => void;
  notify: (n: { title: string; body?: string; app?: string }) => void;
  dismissBanner: (id: string) => void;
};

const SystemContext = createContext<SystemState | null>(null);

export function SystemProvider({
  children,
  onRestart,
}: {
  children: ReactNode;
  onRestart: () => void;
}) {
  const [power, setPower] = useState<Power>("booting");
  const [overlay, setOverlay] = useState<Overlay>(null);
  const [banners, setBanners] = useState<Banner[]>([]);
  const restartRef = useRef(onRestart);
  restartRef.current = onRestart;

  const dismissBanner = useCallback(
    (id: string) => setBanners((b) => b.filter((x) => x.id !== id)),
    [],
  );

  const notify = useCallback<SystemState["notify"]>(
    (n) => {
      const item = { id: uid(), title: n.title, body: n.body ?? "", app: n.app ?? "settings" };
      notificationsStore.set((list) =>
        [{ ...item, at: Date.now(), read: false }, ...list].slice(0, 60),
      );
      const s = settingsStore.get();
      if (s.dnd) return;
      setBanners((b) => [...b.slice(-3), item]);
      if (s.uiSounds) play("pop");
      window.setTimeout(() => dismissBanner(item.id), 5500);
    },
    [dismissBanner],
  );

  const value = useMemo<SystemState>(
    () => ({
      power,
      overlay,
      banners,
      setOverlay,
      toggleOverlay: (o) => setOverlay((cur) => (cur === o ? null : o)),
      closeOverlay: () => setOverlay(null),
      bootDone: () => setPower(sessionStorage.getItem("os.unlocked") ? "on" : "locked"),
      unlock: () => {
        sessionStorage.setItem("os.unlocked", "1");
        setPower("on");
      },
      lock: () => {
        setOverlay(null);
        setPower("locked");
      },
      sleep: () => {
        setOverlay(null);
        setPower("sleeping");
      },
      wake: () => setPower("locked"),
      restart: () => {
        setOverlay(null);
        setPower("restarting");
        window.setTimeout(() => {
          restartRef.current();
          sessionStorage.removeItem("os.unlocked");
          setPower("booting");
        }, 1400);
      },
      shutdown: () => {
        setOverlay(null);
        restartRef.current();
        setPower("off");
      },
      powerOn: () => setPower("booting"),
      notify,
      dismissBanner,
    }),
    [power, overlay, banners, notify, dismissBanner],
  );

  return <SystemContext.Provider value={value}>{children}</SystemContext.Provider>;
}

export function useSystem(): SystemState {
  const ctx = useContext(SystemContext);
  if (!ctx) throw new Error("useSystem must be used inside SystemProvider");
  return ctx;
}

/** Closes the overlay on Escape. */
export function useEscape(active: boolean, close: () => void) {
  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active, close]);
}
