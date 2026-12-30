import type { NetworkName } from "../../domain/network.ts";
import { OnchainRaids } from "./onchain-raids.ts";
import type { RaidSettings } from "./onchain-raids.ts";

const SECRET_BYTES = 64;

export function readSecret(text: string) {
  const bytes: unknown = JSON.parse(text);
  const isSecret =
    Array.isArray(bytes) &&
    bytes.length === SECRET_BYTES &&
    bytes.every((byte) => Number.isInteger(byte) && byte >= 0 && byte < 256);
  if (!isSecret) throw new Error("The wallet setting is not a Solana keypair");
  return Uint8Array.from(bytes);
}

type Settings = Record<string, string | undefined>;

function readSettings(
  network: NetworkName,
  settings: Settings,
): (Omit<RaidSettings, "wallet"> & { wallet: string | null }) | null {
  const isMainnet = network === "mainnet";
  const rpc = isMainnet ? settings.MAINNET_RPC_URL : settings.DEVNET_RPC_URL;
  const raidConfig = isMainnet ? settings.MAINNET_RAID_CONFIG : settings.DEVNET_RAID_CONFIG;
  if (!rpc || !raidConfig) return null;
  if (isMainnet) return { network, rpc, raidConfig, wallet: null };
  return settings.DEVNET_WALLET
    ? { network, rpc, raidConfig, wallet: settings.DEVNET_WALLET }
    : null;
}

export const isOpen = (network: NetworkName, settings: Settings = process.env) =>
  readSettings(network, settings) !== null;

export const homeNetwork = (settings: Settings = process.env): NetworkName =>
  isOpen("devnet", settings) && !isOpen("mainnet", settings) ? "devnet" : "mainnet";

const opened = new Map<NetworkName, OnchainRaids>();

export function raidsOn(network: NetworkName) {
  const known = opened.get(network);
  if (known) return known;
  const settings = readSettings(network, process.env);
  if (!settings) return null;
  const { wallet } = settings;
  const raids = new OnchainRaids({ ...settings, wallet: wallet ? readSecret(wallet) : null });
  opened.set(network, raids);
  return raids;
}
