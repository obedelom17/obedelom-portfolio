import { useSyncExternalStore } from "react";

/**
 * A tiny persisted store. The server and the first client render both use `initial`;
 * saved data is loaded by `hydrateStores()` after mount so hydration always matches.
 */
type Listener = () => void;
export type Store<T> = {
  get: () => T;
  set: (next: T | ((prev: T) => T)) => void;
  patch: (partial: Partial<T>) => void;
  use: () => T;
  hydrate: () => void;
};

const registry: Store<never>[] = [];

export function createStore<T>(key: string | null, initial: T): Store<T> {
  let state = initial;
  let hydrated = false;
  const listeners = new Set<Listener>();
  const emit = () => listeners.forEach((l) => l());
  const subscribe = (l: Listener) => {
    listeners.add(l);
    return () => void listeners.delete(l);
  };

  const store: Store<T> = {
    get: () => state,
    set: (next) => {
      state = typeof next === "function" ? (next as (prev: T) => T)(state) : next;
      if (key && typeof window !== "undefined" && hydrated) {
        try {
          localStorage.setItem(key, JSON.stringify(state));
        } catch {
          /* storage full or blocked: the value still lives in memory */
        }
      }
      emit();
    },
    patch: (partial) => store.set((prev) => ({ ...prev, ...partial })),
    use: () =>
      useSyncExternalStore(
        subscribe,
        () => state,
        () => initial,
      ),
    hydrate: () => {
      if (hydrated || typeof window === "undefined") return;
      hydrated = true;
      if (!key) return;
      try {
        const raw = localStorage.getItem(key);
        if (raw === null) return;
        const saved: unknown = JSON.parse(raw);
        const isObject = (v: unknown): v is Record<string, unknown> =>
          typeof v === "object" && v !== null && !Array.isArray(v);
        state =
          isObject(initial) && isObject(saved) ? ({ ...initial, ...saved } as T) : (saved as T);
        emit();
      } catch {
        /* corrupted value: keep the defaults */
      }
    },
  };
  registry.push(store as unknown as Store<never>);
  return store;
}

export function hydrateStores() {
  registry.forEach((s) => s.hydrate());
}

export const uid = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
