"use client";

import { AnimatePresence } from "motion/react";
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import type { Account } from "@/application/account";
import type { LiveRaidState } from "@/application/live-raid";
import { LiveRaidSession } from "@/application/live-raid-session";
import { avatarStore } from "@/infrastructure/avatar-store";
import { liveRaids } from "@/infrastructure/http-live-raids";
import { LoginDialog } from "../login/login-dialog";
import { useAccount } from "../login/use-account";
import { RaidScreen } from "../raid/raid-screen";
import { RaidSound } from "../raid/raid-sound";
import { LiveResult } from "./live-result";

export function LiveGame({ state }: { state: LiveRaidState }) {
  const { account } = useAccount();
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const login = useCallback(() => setIsLoggingIn(true), []);
  return (
    <>
      <LiveTable
        key={account?.address ?? "watching"}
        state={state}
        account={account}
        onLogin={login}
      />
      <AnimatePresence>
        {isLoggingIn && <LoginDialog key="login" onClose={() => setIsLoggingIn(false)} />}
      </AnimatePresence>
    </>
  );
}

type LiveTableProps = { state: LiveRaidState; account: Account | null; onLogin: () => void };

function LiveTable({ state, account, onLogin }: LiveTableProps) {
  const [session] = useState(
    () => new LiveRaidSession(liveRaids, state, account?.address ?? null, avatarStore.read()),
  );
  const [sound] = useState(() => new RaidSound());
  const snapshot = useSyncExternalStore(session.subscribe, session.getSnapshot, session.getSnapshot);

  useEffect(() => session.start(), [session]);

  return (
    <RaidScreen
      session={session}
      sound={sound}
      coin={state}
      onFund={() => (account ? session.fund() : onLogin())}
      invitation={
        account
          ? { action: "Get test SOL", hint: "it is free" }
          : { action: "Login", hint: "to join this raid" }
      }
      result={
        <LiveResult
          symbol={state.symbol}
          seconds={session.raid.elapsed}
          raiders={session.raid.wallets.filter(({ hits }) => hits > 0).length}
          wallet={snapshot.wallet}
        />
      }
    />
  );
}
