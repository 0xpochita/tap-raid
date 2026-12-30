import type { Metadata } from "next";
import { RaiderPage } from "../../../raiders/raider-page";

export const metadata: Metadata = { title: "Raider | Tap Raid" };

export default function Page({ params }: PageProps<"/mainnet/raiders/[address]">) {
  return <RaiderPage network="mainnet" params={params} />;
}
