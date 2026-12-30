import type { NetworkName } from "../domain/network.ts";

const clusters: Record<NetworkName, string> = { devnet: "?cluster=devnet", mainnet: "" };

export const exploreOn = (network: NetworkName, kind: "tx" | "account", address: string) =>
  `https://solscan.io/${kind}/${address}${clusters[network]}`;
