import type { Metadata } from "next";
import { coinCatalog } from "@/infrastructure/mock-coin-catalog";
import { PageFrame } from "../market/page-shell";
import { OwnProfile } from "./own-profile";

export const metadata: Metadata = { title: "Your profile | Tap Raid" };

export default function ProfilePage() {
  return (
    <PageFrame current="Profile">
      <OwnProfile listed={coinCatalog.list().map(({ symbol }) => symbol)} />
    </PageFrame>
  );
}
