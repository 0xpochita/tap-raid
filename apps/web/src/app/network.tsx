"use client";

import { createContext, useContext } from "react";
import type { ReactNode } from "react";
import type { NetworkName } from "@/domain/network";
import { raidsFor } from "@/infrastructure/http-live-raids";

const NetworkContext = createContext<NetworkName | null>(null);

type NetworkProviderProps = { network: NetworkName; children: ReactNode };

export function NetworkProvider({ network, children }: NetworkProviderProps) {
  return <NetworkContext value={network}>{children}</NetworkContext>;
}

export function useNetwork() {
  const network = useContext(NetworkContext);
  if (!network) throw new Error("This part of the page needs a NetworkProvider");
  return network;
}

export const useRaids = () => raidsFor(useNetwork());
