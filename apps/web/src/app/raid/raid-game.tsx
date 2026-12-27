"use client";

import { AnimatePresence } from "motion/react";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { CROWD_SIZE } from "@/application/crowd";
import { keepOwnRecord } from "@/application/own-record";
import { addTestFunds, demoExchange, keepPurse } from "@/application/purse";
import { PLAYER, RaidSession } from "@/application/raid-session";
import type { Coin } from "@/domain/coin";
import { purseStore } from "@/infrastructure/browser-purse-store";
import { recordStore } from "@/infrastructure/browser-record-store";
import { demoRates } from "@/infrastructure/demo-rates";
import { BuyDialog } from "../purse/buy-dialog";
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
  const [isBuying, setIsBuying] = useState(false);
  const purse = usePurse();
  const snapshot = useSyncExternalStore(
    session.subscribe,
    session.getSnapshot,
    session.getSnapshot,
  );
  const exchange = useMemo(
    () => demoExchange(purseStore, demoRates, (raid) => session.deposit(raid)),
    [session],
  );

  useEffect(() => {
    const trader = Number(/^#raider-(\d+)$/.exec(window.location.hash)?.[1]);
    if (trader > PLAYER && trader <= CROWD_SIZE) session.showRaider(trader);
  }, [session]);
  useEffect(() => keepPurse(session, purseStore), [session]);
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
      onBuy={() => setIsBuying(true)}
      result={
        <Result snapshot={snapshot} symbol={coin.symbol} onRestart={() => session.restart()} />
      }
    >
      <AnimatePresence>
        {isBuying && (
          <BuyDialog
            key="buy"
            exchange={exchange}
            balances={purse}
            onAddFunds={() => purseStore.write(addTestFunds(purseStore.read()))}
            onBought={() => setIsBuying(false)}
            onClose={() => setIsBuying(false)}
          />
        )}
      </AnimatePresence>
    </RaidScreen>
  );
}
