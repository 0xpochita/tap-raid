import type { Metadata } from "next";
import { LaunchPage } from "../../launch/launch-page";

export const metadata: Metadata = { title: "Launch a coin | Tap Raid" };

export default function Page() {
  return <LaunchPage network="mainnet" />;
}
