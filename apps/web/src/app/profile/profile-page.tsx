import type { NetworkName } from "@/domain/network";
import { isOpen } from "@/infrastructure/meteora/network-settings";
import { ComingSoon } from "../market/coming-soon";
import { PageFrame } from "../market/page-shell";
import { OwnProfile } from "./own-profile";

export function ProfilePage({ network }: { network: NetworkName }) {
  return (
    <PageFrame network={network} current="Profile">
      {isOpen(network) ? <OwnProfile /> : <ComingSoon network={network} />}
    </PageFrame>
  );
}
