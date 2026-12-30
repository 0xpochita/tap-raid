import { createBrowserStore } from "./browser-store";

export const betaStore = createBrowserStore(
  "tap-raid-beta-read",
  false,
  (saved) => saved === true,
  () => sessionStorage,
);
