import type { Metadata } from "next";
import { PageShell } from "../market/page-shell";
import { LaunchForm } from "./launch-form";

export const metadata: Metadata = { title: "Launch a coin | Tap Raid" };

export default function LaunchPage() {
  return (
    <PageShell
      current="Launch coin"
      title="Launch your own boss fight"
      intro="Name a coin and pick its face. It gets a real Meteora pool on Solana devnet, and its raid starts at once."
    >
      <LaunchForm />
    </PageShell>
  );
}
