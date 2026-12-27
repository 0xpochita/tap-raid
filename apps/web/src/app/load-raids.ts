import { connection } from "next/server";
import type { LiveRaidState } from "@/application/live-raid";
import { devnetRaids } from "@/infrastructure/meteora/devnet-settings";

export async function loadRaids(): Promise<LiveRaidState[] | null> {
  await connection();
  try {
    return (await devnetRaids()?.list()) ?? null;
  } catch (error) {
    console.error("The devnet raids are not readable", error);
    return null;
  }
}
