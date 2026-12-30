import { useSyncExternalStore } from "react";
import { betaStore } from "@/infrastructure/beta-store";

export const useBetaRead = () =>
  useSyncExternalStore(betaStore.subscribe, betaStore.read, () => true);
