import { useState, useSyncExternalStore } from "react";
import { tourStore } from "@/infrastructure/tour-store";
import { useBetaRead } from "../market/use-beta";
import { useNetwork } from "../network";

export type TourName = "home" | "raid";

const allSeen: TourName[] = ["home", "raid"];

export function useTour(name: TourName) {
  const isMainnet = useNetwork() === "mainnet";
  const isBetaRead = useBetaRead();
  const seen = useSyncExternalStore(tourStore.subscribe, tourStore.read, () => allSeen);
  const [isAsked, setIsAsked] = useState(false);
  const waitsForBeta = isMainnet && !isBetaRead;
  return {
    isOpen: isAsked || (!seen.includes(name) && !waitsForBeta),
    open: () => setIsAsked(true),
    close: () => {
      setIsAsked(false);
      tourStore.write([...new Set([...tourStore.read(), name])]);
    },
  };
}
