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

let raids: DevnetRaids | null = null;

export function devnetRaids() {
  if (raids) return raids;
  const { DEVNET_RPC_URL, DEVNET_WALLET, DEVNET_RAID_CONFIG, DEVNET_PLAY_POOL } = process.env;
  if (!DEVNET_RPC_URL || !DEVNET_WALLET || !DEVNET_RAID_CONFIG || !DEVNET_PLAY_POOL) return null;
  raids = new DevnetRaids({
    rpc: DEVNET_RPC_URL,
    wallet: readSecret(DEVNET_WALLET),
    raidConfig: DEVNET_RAID_CONFIG,
    playPool: DEVNET_PLAY_POOL,
  });
  return raids;
}
