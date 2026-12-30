import type { Connection } from "@solana/web3.js";
import type { NetworkName } from "../../domain/network.ts";

const genesisHashes: Record<NetworkName, string> = {
  devnet: "EtWTRABZaYq6iMfeYKouRu166VU2xqa1wcaWoxPkrZBG",
  mainnet: "5eykt4UsFv8P8NJdTREpY1vzqKqZKvdpKuc147dw2N9d",
};

export async function assertNetwork(connection: Connection, network: NetworkName) {
  if ((await connection.getGenesisHash()) !== genesisHashes[network]) {
    throw new Error(`The RPC is not on ${network}`);
  }
}
