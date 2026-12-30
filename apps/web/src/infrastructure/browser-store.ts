import type { Store } from "@/application/store";

export function createBrowserStore<Value>(
  key: string,
  empty: Value,
  parse: (saved: unknown) => Value,
  storage: () => Storage = () => localStorage,
): Store<Value> {
  const listeners = new Set<() => void>();
  let text: string | null = null;
  let value = empty;
  let isStorageBlocked = false;

  function blockStorage(error: unknown) {
    isStorageBlocked = true;
    console.warn(`This browser does not keep ${key} after the tab closes`, error);
  }

  function parseText(saved: string | null) {
    if (saved === null) return empty;
    try {
      return parse(JSON.parse(saved));
    } catch (error) {
      console.warn(`The saved ${key} is unreadable and starts again`, error);
      return empty;
    }
  }

  function refresh() {
    if (isStorageBlocked || typeof window === "undefined") return;
    try {
      const latest = storage().getItem(key);
      if (latest === text) return;
      text = latest;
      value = parseText(latest);
    } catch (error) {
      blockStorage(error);
    }
  }

  return {
    read: () => {
      refresh();
      return value;
    },
    write: (next) => {
      value = next;
      text = JSON.stringify(next);
      try {
        if (!isStorageBlocked) storage().setItem(key, text);
      } catch (error) {
        blockStorage(error);
      }
      for (const listener of listeners) listener();
    },
    subscribe: (listener) => {
      listeners.add(listener);
      window.addEventListener("storage", listener);
      return () => {
        listeners.delete(listener);
        window.removeEventListener("storage", listener);
      };
    },
  };
}

export const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;
