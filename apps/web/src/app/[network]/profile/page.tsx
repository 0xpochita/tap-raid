import type { Metadata } from "next";
import { isOpen } from "@/infrastructure/meteora/network-settings";
import { ComingSoon } from "../../market/coming-soon";
import { PageFrame } from "../../market/page-shell";
import { OwnProfile } from "../../profile/own-profile";
import { networkOf, networkParams } from "../../read-network";

export const metadata: Metadata = { title: "Your profile | Tap Raid" };

export const generateStaticParams = networkParams;

export default async function ProfilePage({ params }: PageProps<"/[network]/profile">) {
  const network = await networkOf(params);
  return (
    <PageFrame network={network} current="Profile">
      {isOpen(network) ? <OwnProfile /> : <ComingSoon network={network} />}
    </PageFrame>
  );
}
