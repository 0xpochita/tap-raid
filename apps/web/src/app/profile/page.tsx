import type { Metadata } from "next";
import { PageFrame } from "../market/page-shell";
import { OwnProfile } from "./own-profile";

export const metadata: Metadata = { title: "Your profile | Tap Raid" };

export default function ProfilePage() {
  return (
    <PageFrame current="Profile">
      <OwnProfile />
    </PageFrame>
  );
}
