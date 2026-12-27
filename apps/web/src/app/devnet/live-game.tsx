"use client";

import { AnimatePresence } from "motion/react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import type { Account } from "@/application/account";
import type { LiveRaidState } from "@/application/live-raid";
import { LiveRaidSession } from "@/application/live-raid-session";
import { keepOwnRecord } from "@/application/own-record";
import { recordStore } from "@/infrastructure/browser-record-store";
import { liveRaids } from "@/infrastructure/http-live-raids";
import { LoginDialog } from "../login/login-dialog";
import { useAccount } from "../login/use-account";
import { BuyDialog } from "../purse/buy-dialog";
import { RaidScreen } from "../raid/raid-screen";
import { RaidSound } from "../raid/raid-sound";
import { LiveResult } from "./live-result";
import { liveExchange } from "./live-exchange";

const MILLISECONDS = 1_000;

type Loaded = { session: LiveRaidSession; state: LiveRaidState; account: Account | null };

export function LiveGame({ pool }: { pool: string }) {
  const { account } = useAccount();
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const login = useCallback(() => setIsLoggingIn(true), []);
  return (
    <>
      <LiveRaidLoader key={account?.address} pool={pool} account={account} onLogin={login} />
      <AnimatePresence>
        {isLoggingIn && <LoginDialog key="login" onClose={() => setIsLoggingIn(false)} />}
      </AnimatePresence>
    </>
  );
}

type LiveRaidLoaderProps = { pool: string; account: Account | null; onLogin: () => void };

function LiveRaidLoader({ pool, account, onLogin }: LiveRaidLoaderProps) {
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  useEffect(() => {
    let isCurrent = true;
    liveRaids.read(pool).then(
      (state) => {
        if (!isCurrent) return;
        const session = new LiveRaidSession(liveRaids, state, account?.address ?? null);
        setLoaded({ session, state, account });
      },
      (error: unknown) => {
        if (isCurrent) setProblem(error instanceof Error ? error.message : "Devnet did not answer");
      },
    );
    return () => {
      isCurrent = false;
    };
  }, [pool, account]);

  if (loaded) return <LiveTable {...loaded} onLogin={onLogin} />;
  return (
    <main className="grid h-dvh place-items-center p-6 text-center">
      {problem ? (
        <div className="flex flex-col items-center gap-4">
          <h1 className="text-2xl font-normal tracking-tight">This raid did not open</h1>
          <p className="text-muted">{problem}</p>
          <Link href="/" className="rounded-full bg-red px-6 py-3 font-semibold text-panel">
            Back to all raids
          </Link>
        </div>
      ) : (
        <p className="text-muted">Reading the raid from devnet...</p>
      )}
    </main>
  );
}

function LiveTable({ session, state, account, onLogin }: Loaded & { onLogin: () => void }) {
  const { symbol, name, picture, startedAt } = state;
  const [sound] = useState(() => new RaidSound());
  const [isBuying, setIsBuying] = useState(false);
  const [isFunding, setIsFunding] = useState(false);
  const snapshot = useSyncExternalStore(session.subscribe, session.getSnapshot, session.getSnapshot);
  const exchange = useMemo(() => liveExchange(liveRaids), []);
  const explore = useCallback((address: string) => liveRaids.explore("account", address), []);

  useEffect(() => session.start(), [session]);
  useEffect(
    () =>
      keepOwnRecord(
        session,
        { symbol, name, picture },
        recordStore,
        () => startedAt * MILLISECONDS,
      ),
    [session, symbol, name, picture, startedAt],
  );

  const addFunds = async () => {
    setIsFunding(true);
    try {
      await liveRaids.fund();
      await session.refreshBalance();
    } catch (error) {
      console.error("The devnet faucet did not answer", error);
    } finally {
      setIsFunding(false);
    }
  };

  return (
    <RaidScreen
      session={session}
      sound={sound}
      coin={{ symbol, name, picture }}
      label="DEVNET: test money"
      onBuy={() => (account ? setIsBuying(true) : onLogin())}
      invitation={account ? undefined : { action: "Login", hint: "to raid on devnet" }}
      receipt={session.getReceipt()}
      result={
        <LiveResult
          state={session.getState()}
          snapshot={snapshot}
          raiders={session.raid.traders.length}
          explore={explore}
        />
      }
    >
      <AnimatePresence>
        {isBuying && (
          <BuyDialog
            key="buy"
            exchange={exchange}
            balances={{ SOL: session.getBalance().sol }}
            onAddFunds={addFunds}
            isAddingFunds={isFunding}
            onBought={() => void session.refreshBalance()}
            onClose={() => setIsBuying(false)}
          />
        )}
      </AnimatePresence>
    </RaidScreen>
  );
}
