import { after, connection } from "next/server";
import type { LiveRaidState } from "@/application/live-raid";
import type { NetworkName } from "@/domain/network";
import { raidsOn } from "@/infrastructure/meteora/network-settings";

export async function loadRaids(network: NetworkName): Promise<LiveRaidState[] | null> {
  await connection();
  try {
    const raids = raidsOn(network);
    if (!raids) return null;
    after(() => raids.graduateWonRaids());
    return await raids.list();
  } catch (error) {
    console.error(`The ${network} raids are not readable`, error);
    return null;
  }
}
