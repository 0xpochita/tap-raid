import { isDevnetOpen } from "@/infrastructure/meteora/devnet-settings";
import { ComingSoon } from "./coming-soon";

export function DevnetDown() {
  if (!isDevnetOpen()) return <ComingSoon network="Devnet" />;
  return (
    <p className="rounded-2xl border border-line bg-panel p-6 text-muted">
      Devnet is not answering right now. This page tries again on its own.
    </p>
  );
}
