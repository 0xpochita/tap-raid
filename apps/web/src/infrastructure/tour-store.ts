import { createBrowserStore } from "./browser-store";

const nothingSeen: string[] = [];

export const tourStore = createBrowserStore("tap-raid-tours", nothingSeen, (saved) =>
  Array.isArray(saved) ? saved.filter((name) => typeof name === "string") : nothingSeen,
);
