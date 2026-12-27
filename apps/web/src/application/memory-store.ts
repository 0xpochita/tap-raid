import type { Store } from "./store.ts";

export function memoryStore<Value>(value: Value): Store<Value> {
  let current = value;
  return {
    read: () => current,
    write: (next) => {
      current = next;
    },
    subscribe: () => () => {},
  };
}
