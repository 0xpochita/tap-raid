import type { Metadata } from "next";
import { coinCatalog } from "@/infrastructure/mock-coin-catalog";
import { PageShell } from "../market/page-shell";
import { LaunchForm } from "./launch-form";

export const metadata: Metadata = { title: "Launch a coin | Tap Raid" };

export default function LaunchPage() {
  const coins = coinCatalog.list();
  return (
    <PageShell
      current="Launch coin"
      title="Launch your own boss fight"
      intro="Name a coin, pick its face, and play its first raid right away. This is a preview: nothing goes on-chain and nobody else can see it."
    >
      <LaunchForm
        taken={coins.map(({ symbol }) => symbol)}
        pictures={coins.map(({ name, picture }) => ({ name, picture }))}
      />
    </PageShell>
  );
}
