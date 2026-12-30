export const networks = ["mainnet", "devnet"] as const;

export type NetworkName = (typeof networks)[number];

export const networkLabels: Record<NetworkName, string> = { mainnet: "Mainnet", devnet: "Devnet" };

export const readNetwork = (text: string) => networks.find((network) => network === text) ?? null;
