import { useState, useSyncExternalStore } from "react";
import { tourStore } from "@/infrastructure/tour-store";

export type TourName = "home" | "raid";

const allSeen: TourName[] = ["home", "raid"];

export function useTour(name: TourName) {
  const seen = useSyncExternalStore(tourStore.subscribe, tourStore.read, () => allSeen);
  const [isAsked, setIsAsked] = useState(false);
  return {
    isOpen: isAsked || !seen.includes(name),
    open: () => setIsAsked(true),
    close: () => {
      setIsAsked(false);
      tourStore.write([...new Set([...tourStore.read(), name])]);
    },
  };
}
