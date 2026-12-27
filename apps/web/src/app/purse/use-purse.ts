import { useSyncExternalStore } from "react";
import { startingPurse } from "@/application/purse";
import { purseStore } from "@/infrastructure/browser-purse-store";

export const usePurse = () =>
  useSyncExternalStore(purseStore.subscribe, purseStore.read, () => startingPurse);
