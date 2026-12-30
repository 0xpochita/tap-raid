import type { Metadata } from "next";
import { ProfilePage } from "../../profile/profile-page";

export const metadata: Metadata = { title: "Your profile | Tap Raid" };

export default function Page() {
  return <ProfilePage network="mainnet" />;
}
