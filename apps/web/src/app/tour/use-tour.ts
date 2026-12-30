import { useState, useSyncExternalStore } from "react";
import { tourStore } from "@/infrastructure/tour-store";
import { useNetwork } from "../network";

export type TourName = "home" | "raid" | "beta";

const allSeen: TourName[] = ["home", "raid", "beta"];

export function useTour(name: TourName) {
  const isMainnet = useNetwork() === "mainnet";
  const seen = useSyncExternalStore(tourStore.subscribe, tourStore.read, () => allSeen);
  const [isAsked, setIsAsked] = useState(false);
  const waitsForBeta = name !== "beta" && isMainnet && !seen.includes("beta");
  return {
    isOpen: isAsked || (!seen.includes(name) && !waitsForBeta),
    open: () => setIsAsked(true),
    close: () => {
      setIsAsked(false);
      tourStore.write([...new Set([...tourStore.read(), name])]);
    },
  };
}
