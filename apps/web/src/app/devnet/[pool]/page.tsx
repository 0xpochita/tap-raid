import type { Metadata } from "next";
import { Suspense } from "react";
import { LiveGame } from "../live-game";

export const metadata: Metadata = { title: "Devnet raid | Tap Raid" };

async function LiveRaidPage({ params }: Pick<PageProps<"/devnet/[pool]">, "params">) {
  const { pool } = await params;
  return <LiveGame key={pool} pool={pool} />;
}

export default function DevnetRaidPage({ params }: PageProps<"/devnet/[pool]">) {
  return (
    <Suspense>
      <LiveRaidPage params={params} />
    </Suspense>
  );
}
