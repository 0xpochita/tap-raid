"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { CROWD_SIZE } from "@/application/crowd";
import { keepOwnRecord } from "@/application/own-record";
import { RaidPurse } from "@/application/purse";
import { PLAYER, RaidSession } from "@/application/raid-session";
import type { Coin } from "@/domain/coin";
import { purseStore } from "@/infrastructure/browser-purse-store";
import { recordStore } from "@/infrastructure/browser-record-store";
import { demoPrices } from "@/infrastructure/demo-prices";
import { usePurse } from "../purse/use-purse";
import { RaidScreen } from "./raid-screen";
import { RaidSound } from "./raid-sound";
import { Result } from "./result";

const UPLOADED = "blob:";
const UPLOADED_STAND_IN = "/coins/gift.webp";

type RaidGameProps = { coin: Coin; onExit?: () => void };

export function RaidGame({ coin, onExit }: RaidGameProps) {
  const [session] = useState(() => new RaidSession(coin.seed, coin.startedSeconds));
  const [sound] = useState(() => new RaidSound());
  const [purse] = useState(() => new RaidPurse(session, purseStore, demoPrices));
  const { pay } = usePurse();
  const snapshot = useSyncExternalStore(
    session.subscribe,
    session.getSnapshot,
    session.getSnapshot,
  );
  useEffect(() => {
    const trader = Number(/^#raider-(\d+)$/.exec(window.location.hash)?.[1]);
    if (trader > PLAYER && trader <= CROWD_SIZE) session.showRaider(trader);
  }, [session]);
  useEffect(() => purse.open(), [purse]);
  useEffect(() => {
    const picture = coin.picture.startsWith(UPLOADED) ? UPLOADED_STAND_IN : coin.picture;
    return keepOwnRecord(session, { ...coin, picture }, recordStore, Date.now);
  }, [session, coin]);

  return (
    <RaidScreen
      session={session}
      sound={sound}
      coin={coin}
      label="SIMULATION: no real money"
      onExit={onExit}
      pay={pay}
      onPay={(currency) => purse.payWith(currency)}
      onFund={() => purse.addFunds()}
      result={
        <Result snapshot={snapshot} symbol={coin.symbol} onRestart={() => session.restart()} />
      }
    />
  );
}
