import { networkLabels } from "@/domain/network";
import type { NetworkName } from "@/domain/network";
import { isOpen } from "@/infrastructure/meteora/network-settings";
import { ComingSoon } from "./coming-soon";

export function NetworkDown({ network }: { network: NetworkName }) {
  if (!isOpen(network)) return <ComingSoon network={network} />;
  return (
    <p className="rounded-2xl border border-line bg-panel p-6 text-muted">
      {networkLabels[network]} is not answering right now. This page tries again on its own.
    </p>
  );
}
