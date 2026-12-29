import type { Metadata } from "next";
import { isDevnetOpen } from "@/infrastructure/meteora/devnet-settings";
import { ComingSoon } from "../market/coming-soon";
import { PageFrame } from "../market/page-shell";
import { OwnProfile } from "./own-profile";

export const metadata: Metadata = { title: "Your profile | Tap Raid" };

export default function ProfilePage() {
  return (
    <PageFrame current="Profile">
      {isDevnetOpen() ? <OwnProfile /> : <ComingSoon network="Devnet" />}
    </PageFrame>
  );
}
