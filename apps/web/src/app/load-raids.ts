import { after, connection } from "next/server";
import type { LiveRaidState } from "@/application/live-raid";
import { devnetRaids } from "@/infrastructure/meteora/devnet-settings";

export async function loadRaids(): Promise<LiveRaidState[] | null> {
  await connection();
  const raids = devnetRaids();
  if (!raids) return null;
  after(() => raids.graduateWonRaids());
  try {
    return await raids.list();
  } catch (error) {
    console.error("The devnet raids are not readable", error);
    return null;
  }
}
