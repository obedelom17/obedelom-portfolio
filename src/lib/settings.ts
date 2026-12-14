import { createStore } from "./store";

export const ACCENTS = {
  green: { label: ["Vert", "Green"], value: "oklch(0.55 0.17 148)" },
  blue: { label: ["Bleu", "Blue"], value: "oklch(0.58 0.19 255)" },
  violet: { label: ["Violet", "Violet"], value: "oklch(0.55 0.22 295)" },
  pink: { label: ["Rose", "Pink"], value: "oklch(0.62 0.22 350)" },
  red: { label: ["Rouge", "Red"], value: "oklch(0.6 0.22 25)" },
  orange: { label: ["Orange", "Orange"], value: "oklch(0.68 0.17 55)" },
  teal: { label: ["Turquoise", "Teal"], value: "oklch(0.62 0.12 195)" },
} as const;
export type AccentId = keyof typeof ACCENTS;

export const WALLPAPERS = [
  "aurora",
  "waves",
  "stars",
  "matrix",
  "mesh",
  "forest",
  "sunset",
  "paper",
] as const;
export type WallpaperId = (typeof WALLPAPERS)[number];

export type Settings = {
  theme: "light" | "dark" | "auto";
  accent: AccentId;
  wallpaper: string; // a WallpaperId, or "custom:<blob id>"
  transparency: boolean;
  motion: "full" | "reduced";
  dockPosition: "bottom" | "left" | "right";
  dockSize: number;
  dockMagnify: boolean;
  dockAutohide: boolean;
  desktopIcons: boolean;
  snap: boolean;
  brightness: number;
  nightShift: boolean;
  volume: number;
  uiSounds: boolean;
  fontScale: number;
  highContrast: boolean;
  clock24: boolean;
  seconds: boolean;
  timezone: string;
  wifi: boolean;
  bluetooth: boolean;
  airplane: boolean;
  dnd: boolean;
  userName: string;
  userColor: AccentId;
  removedApps: string[];
  pinned: string[];
};

export const defaultSettings: Settings = {
  theme: "dark",
  accent: "green",
  wallpaper: "aurora",
  transparency: true,
  motion: "full",
  dockPosition: "bottom",
  dockSize: 52,
  dockMagnify: true,
  dockAutohide: false,
  desktopIcons: true,
  snap: true,
  brightness: 100,
  nightShift: false,
  volume: 70,
  uiSounds: true,
  fontScale: 1,
  highContrast: false,
  clock24: true,
  seconds: false,
  timezone: "Africa/Lome",
  wifi: true,
  bluetooth: true,
  airplane: false,
  dnd: false,
  userName: "Visiteur",
  userColor: "green",
  removedApps: [],
  pinned: ["about", "projects", "files", "browser", "music", "photos", "terminal", "settings"],
};

export const settingsStore = createStore<Settings>("os.settings.v1", defaultSettings);
export const useSettings = () => settingsStore.use();
export const setSetting = <K extends keyof Settings>(key: K, value: Settings[K]) =>
  settingsStore.patch({ [key]: value } as Partial<Settings>);
