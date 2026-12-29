import { DevnetRaids } from "./devnet-raids.ts";

const SECRET_BYTES = 64;

export function readSecret(text: string) {
  const bytes: unknown = JSON.parse(text);
  const isSecret =
    Array.isArray(bytes) &&
    bytes.length === SECRET_BYTES &&
    bytes.every((byte) => Number.isInteger(byte) && byte >= 0 && byte < 256);
  if (!isSecret) throw new Error("DEVNET_WALLET is not a Solana keypair");
  return Uint8Array.from(bytes);
}

type Settings = Record<string, string | undefined>;

function readSettings({ DEVNET_RPC_URL, DEVNET_WALLET, DEVNET_RAID_CONFIG }: Settings) {
  if (!DEVNET_RPC_URL || !DEVNET_WALLET || !DEVNET_RAID_CONFIG) return null;
  return { rpc: DEVNET_RPC_URL, wallet: DEVNET_WALLET, raidConfig: DEVNET_RAID_CONFIG };
}

export const isDevnetOpen = (settings: Settings = process.env) => readSettings(settings) !== null;

let raids: DevnetRaids | null = null;

export function devnetRaids() {
  if (raids) return raids;
  const settings = readSettings(process.env);
  if (!settings) return null;
  raids = new DevnetRaids({ ...settings, wallet: readSecret(settings.wallet) });
  return raids;
}
