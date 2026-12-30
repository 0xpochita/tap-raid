import type { Metadata } from "next";
import { isOpen } from "@/infrastructure/meteora/network-settings";
import { LaunchForm } from "../../launch/launch-form";
import { BetaNotice } from "../../market/beta-notice";
import { ComingSoon } from "../../market/coming-soon";
import { PageShell } from "../../market/page-shell";
import { networkOf, networkParams } from "../../read-network";

export const metadata: Metadata = { title: "Launch a coin | Tap Raid" };

export const generateStaticParams = networkParams;

const intros = {
  mainnet:
    "Name a coin and pick its face. It gets a real Meteora pool on Solana, paid with real SOL, and its raid starts at once.",
  devnet:
    "Name a coin and pick its face. It gets a real Meteora pool on Solana devnet, and its raid starts at once.",
};

export default async function LaunchPage({ params }: PageProps<"/[network]/launch">) {
  const network = await networkOf(params);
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
