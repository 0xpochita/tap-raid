import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { after, connection } from "next/server";
import { Suspense } from "react";
import { PublicKey } from "@solana/web3.js";
import { describeCoin, hasUnreadTrades, readRaid } from "@/application/read-raid";
import { describeVictory } from "@/application/victory";
import { UnknownRaidError } from "@/infrastructure/meteora/devnet-raids";
import { devnetRaids } from "@/infrastructure/meteora/devnet-settings";
import { DevnetDown } from "../../market/devnet-down";
import { RefreshEvery } from "../../market/devnet-notes";
import { PageFrame } from "../../market/page-shell";
import { ArenaRanking } from "../../result/arena-ranking";
import { ReplayResult } from "../../result/replay-result";
import { VictoryBanner } from "../../result/victory-banner";
import { WonCoin } from "../../result/won-coin";
import { RaidSkeleton } from "../../skeleton";
import { LiveGame } from "../live-game";

const RETRY_SECONDS = 5;
const MOVING_SECONDS = 3;

export const metadata: Metadata = { title: "Raid | Tap Raid" };

function readPool(text: string) {
  try {
    return new PublicKey(text);
  } catch {
    return notFound();
  }
}

async function loadRaid(pool: PublicKey) {
  const raids = devnetRaids();
  if (!raids) return null;
  after(() => raids.graduateWonRaids());
  try {
    return await raids.read(pool);
  } catch (error) {
    if (error instanceof UnknownRaidError) return notFound();
    console.error("A devnet raid is not readable", error);
    return null;
  }
}

async function Raid({ params }: Pick<PageProps<"/raids/[pool]">, "params">) {
  const { pool } = await params;
  await connection();
  const state = await loadRaid(readPool(pool));
  if (!state) {
    return (
      <PageFrame current="Raids">
        <RefreshEvery seconds={RETRY_SECONDS} />
        <DevnetDown />
      </PageFrame>
    );
  }
  const victory = state.isOver ? describeVictory(readRaid(state)) : null;
  if (!victory) return <LiveGame key={pool} state={state} />;
  return (
    <PageFrame current="Raids">
      {(!state.normalPool || hasUnreadTrades(state)) && <RefreshEvery seconds={MOVING_SECONDS} />}
      <VictoryBanner coin={describeCoin(state)} victory={victory} />
      <WonCoin state={state} />
      <ArenaRanking ranking={victory.ranking} />
      <ReplayResult key={state.swaps.length} state={state} victory={victory} />
    </PageFrame>
  );
}

export default function RaidPage({ params }: PageProps<"/raids/[pool]">) {
  return (
    <Suspense fallback={<RaidSkeleton />}>
      <Raid params={params} />
    </Suspense>
  );
}
