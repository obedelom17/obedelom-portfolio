import { useEffect, useState } from "react";

type BatteryManager = EventTarget & { level: number; charging: boolean };
type NavigatorWithBattery = Navigator & { getBattery?: () => Promise<BatteryManager> };
type NetworkInformation = {
  effectiveType?: string;
  downlink?: number;
  rtt?: number;
  saveData?: boolean;
};

export function useBattery(): { level: number; charging: boolean } | null {
  const [state, setState] = useState<{ level: number; charging: boolean } | null>(null);
  useEffect(() => {
    const nav = navigator as NavigatorWithBattery;
    if (!nav.getBattery) return;
    let battery: BatteryManager | undefined;
    let gone = false;
    const update = () =>
      battery &&
      !gone &&
      setState({ level: Math.round(battery.level * 100), charging: battery.charging });
    void nav.getBattery().then((b) => {
      battery = b;
      update();
      b.addEventListener("levelchange", update);
      b.addEventListener("chargingchange", update);
    });
    return () => {
      gone = true;
      battery?.removeEventListener("levelchange", update);
      battery?.removeEventListener("chargingchange", update);
    };
  }, []);
  return state;
}

export function useOnline(): { online: boolean; type: string | null; downlink: number | null } {
  const read = () => {
    const c = (navigator as Navigator & { connection?: NetworkInformation }).connection;
    return {
      online: navigator.onLine,
      type: c?.effectiveType ?? null,
      downlink: c?.downlink ?? null,
    };
  };
  const [state, setState] = useState({
    online: true,
    type: null as string | null,
    downlink: null as number | null,
  });
  useEffect(() => {
    const update = () => setState(read());
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);
  return state;
}
