import type { Metadata } from "next";
import { RaidPage } from "../../../raids/raid-page";

export const metadata: Metadata = { title: "Raid | Tap Raid" };

export default function Page({ params }: PageProps<"/mainnet/raids/[pool]">) {
  return <RaidPage network="mainnet" params={params} />;
}
