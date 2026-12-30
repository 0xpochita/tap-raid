import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { after, connection } from "next/server";
import { Suspense } from "react";
import { PublicKey } from "@solana/web3.js";
import { describeCoin, hasUnreadTrades, readRaid } from "@/application/read-raid";
import { describeVictory } from "@/application/victory";
import type { NetworkName } from "@/domain/network";
import { UnknownRaidError } from "@/infrastructure/meteora/onchain-raids";
import { raidsOn } from "@/infrastructure/meteora/network-settings";
import { BetaNotice } from "../../../market/beta-notice";
import { NetworkDown } from "../../../market/network-down";
import { PageFrame } from "../../../market/page-shell";
import { RefreshEvery } from "../../../market/refresh-every";
import { NetworkProvider } from "../../../network";
import { LiveGame } from "../../../raids/live-game";
import { networkOf, networkParams } from "../../../read-network";
import { ArenaRanking } from "../../../result/arena-ranking";
import { ReplayResult } from "../../../result/replay-result";
import { VictoryBanner } from "../../../result/victory-banner";
import { WonCoin } from "../../../result/won-coin";
import { RaidSkeleton } from "../../../skeleton";

const RETRY_SECONDS = 5;
const MOVING_SECONDS = 3;

export const metadata: Metadata = { title: "Raid | Tap Raid" };

export const generateStaticParams = networkParams;

type Params = Pick<PageProps<"/[network]/raids/[pool]">, "params">;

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

async function Raid({ params }: Params) {
  const network = await networkOf(params);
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

export default function RaidPage({ params }: Params) {
  return (
    <Suspense fallback={<RaidSkeleton />}>
      <Raid params={params} />
    </Suspense>
  );
}
