import type { Metadata } from "next";
import { RaidersPage } from "../../raiders/raiders-page";

export const metadata: Metadata = { title: "Raiders | Tap Raid" };

export default function Page() {
  return <RaidersPage network="mainnet" />;
}
