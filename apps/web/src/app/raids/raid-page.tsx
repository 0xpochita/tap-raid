import { notFound } from "next/navigation";
import { after, connection } from "next/server";
import { Suspense } from "react";
import { PublicKey } from "@solana/web3.js";
import { describeCoin, hasUnreadTrades, readRaid } from "@/application/read-raid";
import { describeVictory } from "@/application/victory";
import type { NetworkName } from "@/domain/network";
import { UnknownRaidError } from "@/infrastructure/meteora/onchain-raids";
import { raidsOn } from "@/infrastructure/meteora/network-settings";
import { BetaNotice } from "../market/beta-notice";
import { NetworkDown } from "../market/network-down";
import { PageFrame } from "../market/page-shell";
import { RefreshEvery } from "../market/refresh-every";
import { NetworkProvider } from "../network";
import { LiveGame } from "./live-game";
import { ArenaRanking } from "../result/arena-ranking";
import { ReplayResult } from "../result/replay-result";
import { VictoryBanner } from "../result/victory-banner";
import { WonCoin } from "../result/won-coin";
import { RaidSkeleton } from "../skeleton";

const RETRY_SECONDS = 5;
const MOVING_SECONDS = 3;

type RaidPageProps = { network: NetworkName; params: Promise<{ pool: string }> };

function readPool(text: string) {
  try {
    return new PublicKey(text);
  } catch {
    return notFound();
  }
}

async function loadRaid(network: NetworkName, pool: PublicKey) {
  try {
    const raids = raidsOn(network);
    if (!raids) return null;
    after(() => raids.graduateWonRaids());
    return await raids.read(pool);
  } catch (error) {
    if (error instanceof UnknownRaidError) return notFound();
    console.error(`A ${network} raid is not readable`, error);
    return null;
  }
}

async function Raid({ network, params }: RaidPageProps) {
  const { pool } = await params;
  await connection();
  const state = await loadRaid(network, readPool(pool));
  if (!state) {
    return (
      <PageFrame network={network} current="Raids">
        <RefreshEvery seconds={RETRY_SECONDS} />
        <NetworkDown network={network} />
      </PageFrame>
    );
  }
  const victory = state.isOver ? describeVictory(readRaid(state)) : null;
  if (!victory) {
    return (
      <NetworkProvider network={network}>
        <LiveGame key={pool} state={state} />
        {network === "mainnet" && <BetaNotice />}
      </NetworkProvider>
    );
  }
  return (
    <PageFrame network={network} current="Raids">
      {(!state.normalPool || hasUnreadTrades(state)) && <RefreshEvery seconds={MOVING_SECONDS} />}
      <VictoryBanner coin={describeCoin(state)} victory={victory} />
      <WonCoin state={state} />
      <ArenaRanking network={network} ranking={victory.ranking} />
      <ReplayResult key={state.swaps.length} state={state} victory={victory} />
    </PageFrame>
  );
}

export function RaidPage({ network, params }: RaidPageProps) {
  return (
    <Suspense fallback={<RaidSkeleton />}>
      <Raid network={network} params={params} />
    </Suspense>
  );
}
