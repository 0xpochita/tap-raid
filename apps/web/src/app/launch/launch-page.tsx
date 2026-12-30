import type { NetworkName } from "@/domain/network";
import { isOpen } from "@/infrastructure/meteora/network-settings";
import { LaunchForm } from "./launch-form";
import { BetaNotice } from "../market/beta-notice";
import { ComingSoon } from "../market/coming-soon";
import { PageShell } from "../market/page-shell";

const intros = {
  mainnet:
    "Name a coin and pick its face. It gets a real Meteora pool on Solana, paid with real SOL, and its raid starts at once.",
  devnet:
    "Name a coin and pick its face. It gets a real Meteora pool on Solana devnet, and its raid starts at once.",
};

export function LaunchPage({ network }: { network: NetworkName }) {
  return (
    <PageShell
      network={network}
      current="Launch coin"
      title="Launch your own boss fight"
      intro={intros[network]}
    >
      {network === "mainnet" && isOpen(network) && <BetaNotice />}
      {isOpen(network) ? <LaunchForm /> : <ComingSoon network={network} />}
    </PageShell>
  );
}
