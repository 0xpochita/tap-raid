const clusters = { devnet: "?cluster=devnet", mainnet: "" } as const;

export type NetworkName = keyof typeof clusters;

export const exploreOn = (network: NetworkName, kind: "tx" | "account", address: string) =>
  `https://solscan.io/${kind}/${address}${clusters[network]}`;
