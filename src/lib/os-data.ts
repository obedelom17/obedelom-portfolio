import { createStore } from "./store";

export type CalEvent = { id: string; title: string; date: string; time: string; color: string };
export type Note = { id: string; title: string; body: string; pinned: boolean; updated: number };
export type Todo = {
  id: string;
  text: string;
  done: boolean;
  due: string;
  priority: 0 | 1 | 2;
  created: number;
};
export type Alarm = {
  id: string;
  time: string;
  label: string;
  days: number[];
  on: boolean;
  lastFired: string;
};
export type OsNotification = {
  id: string;
  title: string;
  body: string;
  app: string;
  at: number;
  read: boolean;
};

export const eventsStore = createStore<CalEvent[]>("os.events.v1", []);
export const notesStore = createStore<Note[]>("os.notes.v1", [
  {
    id: "n-1",
    title: "Premiere note",
    body: "Les notes sont enregistrees sur ton appareil.\n\nUtilise la barre laterale pour en creer d'autres.",
    pinned: false,
    updated: Date.now(),
  },
]);
export const todosStore = createStore<Todo[]>("os.todos.v1", [
  {
    id: "t-1",
    text: "Explorer les projets d'Obed",
    done: false,
    due: "",
    priority: 1,
    created: Date.now(),
  },
  {
    id: "t-2",
    text: "Essayer le terminal",
    done: false,
    due: "",
    priority: 0,
    created: Date.now(),
  },
]);
export const alarmsStore = createStore<Alarm[]>("os.alarms.v1", []);
export const citiesStore = createStore<string[]>("os.cities.v1", [
  "Africa/Lome",
  "Europe/Paris",
  "America/New_York",
  "Asia/Tokyo",
]);
export const notificationsStore = createStore<OsNotification[]>("os.notifications.v1", []);
export const scoresStore = createStore<Record<string, number>>("os.scores.v1", {});
export const bookmarksStore = createStore<{ title: string; url: string }[]>("os.bookmarks.v1", [
  { title: "Wikipedia", url: "https://fr.wikipedia.org" },
  {
    title: "OpenStreetMap",
    url: "https://www.openstreetmap.org/export/embed.html?bbox=1.15%2C6.08%2C1.30%2C6.20&layer=mapnik",
  },
  { title: "ObedGPT", url: "https://obedgpt.pages.dev" },
  { title: "FiscAI", url: "https://fiscai-eac.vercel.app" },
]);
