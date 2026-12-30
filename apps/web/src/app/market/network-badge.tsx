"use client";

import { networkLabels } from "@/domain/network";
import { useNetwork } from "../network";

const stripes = {
  mainnet: "bg-red",
  devnet: "bg-[url(/candy-stripe.svg)]",
};

export function NetworkBadge() {
  const network = useNetwork();
  return (
    <p className="flex h-8 shrink-0 items-center overflow-hidden rounded-lg border border-line bg-panel pr-2 text-[11px] sm:pr-2.5 sm:text-xs whitespace-nowrap text-muted">
      <span aria-hidden className={`mr-1.5 h-full w-2 sm:mr-2 ${stripes[network]}`} />
      <span className="font-semibold text-ink">{networkLabels[network]}</span>
      <span className="ml-1.5 max-sm:hidden">Beta Test</span>
    </p>
  );
}
