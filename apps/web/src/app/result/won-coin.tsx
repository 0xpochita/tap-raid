"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { LiveRaidState, Outcome, Refusal } from "@/application/live-raid";
import { useAccount } from "../login/use-account";
import { CoinLogo } from "../market/coin-logo";
import { useNetwork, useRaids } from "../network";
import { formatTokens } from "../raid/draw-board";
import { Bone } from "../skeleton";
import { SnowCap } from "../snow/snow-cap";

const problems: Partial<Record<Refusal, string>> = {
  over: "The coin is still moving to its normal pool",
  nothing: "There is nothing left to do here",
  price: "The price moved. Try again",
  "no-cash": "Not enough SOL for the network cost",
  cancelled: "You did not approve it. Nothing spent",
  unconfirmed: "No confirmation yet. Look at your wallet before you try again",
};

const LATE_AFTER = 20_000;
const GRADUATION_COST = 0.012;

type Move = { isMoved: boolean; isMovedByRaider: boolean; isLate: boolean };

function explain({ isMoved, isMovedByRaider, isLate }: Move) {
  if (isMoved) return "The liquidity is locked for good in Meteora DAMM v2.";
  if (isMovedByRaider) {
    return `One raider logs in, moves it to Meteora DAMM v2 and pays the network cost of about ${GRADUATION_COST} SOL. Then everyone can sell.`;
  }
  return isLate
    ? "This takes longer than usual. You can move it yourself, and the game pays the fee."
    : "It moves to Meteora DAMM v2 on its own in a few seconds. Then you can sell your coins.";
}

type Message = { text: string; receipt: string | null };

export function WonCoin({ state }: { state: LiveRaidState }) {
  const { pool, symbol, picture, normalPool } = state;
  const router = useRouter();
  const raids = useRaids();
  const isMovedByRaider = useNetwork() === "mainnet";
  const { account } = useAccount();
  const [coins, setCoins] = useState<number | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const [message, setMessage] = useState<Message | null>(null);
  const [isLate, setIsLate] = useState(false);

  useEffect(() => {
    if (normalPool) return;
    const timer = setTimeout(() => setIsLate(true), LATE_AFTER);
    return () => clearTimeout(timer);
  }, [normalPool]);

  useEffect(() => {
    if (!account) return;
    let isCurrent = true;
    raids.holding(pool).then(
      (found) => {
        if (isCurrent) setCoins(found);
      },
      (error: unknown) => console.warn("Your coins are not readable", error),
    );
    return () => {
      isCurrent = false;
    };
  }, [raids, account, pool, message]);

  const canMove = !normalPool && (isMovedByRaider ? account !== null : isLate);

  const headline = normalPool
    ? "trades in a normal pool"
    : isMovedByRaider
      ? "is ready for its normal pool"
      : "is moving to its pool";

  const run = async (action: () => Promise<Outcome>, done: string) => {
    setIsBusy(true);
    setMessage(null);
    try {
      const outcome = await action();
      if (outcome.status === "done") {
        setMessage({ text: done, receipt: raids.explore("tx", outcome.signature) });
        router.refresh();
      } else {
        const text = problems[outcome.reason] ?? "Solana did not take that. Try again";
        setMessage({ text, receipt: null });
      }
    } catch {
      setMessage({ text: "No answer from Solana. Look at your balance before you try again", receipt: null });
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <section className="flex flex-wrap items-center gap-x-6 gap-y-4 rounded-2xl border border-line bg-panel p-5">
      <CoinLogo picture={picture} size={56} />
      <div className="min-w-60 flex-1">
        <h2 className="text-2xl font-normal tracking-tight">
          {`$${symbol} ${headline}`}
        </h2>
        <p role="status" className="text-muted">
          {message ? (
            <>
              <span className="font-semibold text-ink">{message.text}</span>{" "}
              {message.receipt && (
                <a href={message.receipt} target="_blank" rel="noreferrer" className="text-red underline">
                  View transaction
                </a>
              )}
            </>
          ) : (
            explain({ isMoved: normalPool !== null, isMovedByRaider, isLate })
          )}
        </p>
      </div>
      {account && (
        <p>
          <span className="block text-xs text-muted">You hold</span>
          <span className="text-lg font-semibold">
            {coins === null ? (
              <Bone className="mt-1 h-5 w-24" />
            ) : (
              `${formatTokens(coins)} ${symbol}`
            )}
          </span>
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <a
          href={raids.explore("account", normalPool ?? pool)}
          target="_blank"
          rel="noreferrer"
          className="flex h-12 items-center rounded-full border border-line px-5 font-semibold hover:border-red"
        >
          See pool
        </a>
        {canMove && (
          <button
            onClick={() => run(() => raids.graduate(pool), "Moved to DAMM v2")}
            disabled={isBusy}
            className="relative h-12 rounded-full bg-red px-6 font-semibold text-panel disabled:bg-muted"
          >
            <SnowCap size="button" />
            {isBusy ? "Moving..." : "Move to DAMM v2"}
          </button>
        )}
        {normalPool && coins !== null && coins > 0 && (
          <button
            onClick={() => run(() => raids.sell(pool), "Sold for SOL")}
            disabled={isBusy}
            className="relative h-12 rounded-full bg-red px-6 font-semibold text-panel disabled:bg-muted"
          >
            <SnowCap size="button" />
            {isBusy ? "Selling..." : "Sell all"}
          </button>
        )}
      </div>
    </section>
  );
}
