"use server";

import { refresh } from "next/cache";
import { raidGateway } from "@/infrastructure/http-raid-gateway";

export async function tapRaid() {
  await raidGateway.tap(1);
  refresh();
}
