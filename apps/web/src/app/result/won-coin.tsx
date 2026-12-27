"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { LiveRaidState, Outcome, Refusal } from "@/application/live-raid";
import { liveRaids } from "@/infrastructure/http-live-raids";
import { useAccount } from "../login/use-account";
import { CoinLogo } from "../market/coin-logo";
import { formatTokens } from "../raid/draw-board";
import { Bone } from "../skeleton";
import { SnowCap } from "../snow/snow-cap";

const problems: Partial<Record<Refusal, string>> = {
  over: "Move the coin to its normal pool first",
  nothing: "There is nothing left to do here",
  price: "The price moved. Try again",
  "no-cash": "Not enough SOL for the network fee",
};

type Message = { text: string; receipt: string | null };

export function WonCoin({ state }: { state: LiveRaidState }) {
  const { pool, symbol, picture, normalPool } = state;
  const router = useRouter();
  const { account } = useAccount();
  const [coins, setCoins] = useState<number | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const [message, setMessage] = useState<Message | null>(null);

  useEffect(() => {
    if (!account) return;
    let isCurrent = true;
    liveRaids.holding(pool).then(
      (found) => {
        if (isCurrent) setCoins(found);
      },
      (error: unknown) => console.warn("Your coins are not readable", error),
    );
    return () => {
      isCurrent = false;
    };
  }, [account, pool, message]);

  const run = async (action: () => Promise<Outcome>, done: string) => {
    setIsBusy(true);
    setMessage(null);
    try {
      const outcome = await action();
      if (outcome.status === "done") {
        setMessage({ text: done, receipt: liveRaids.explore("tx", outcome.signature) });
        router.refresh();
      } else {
        const text = problems[outcome.reason] ?? "Devnet did not take that. Try again";
        setMessage({ text, receipt: null });
      }
    } catch {
      setMessage({ text: "No answer from devnet. Try again", receipt: null });
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <section className="flex flex-wrap items-center gap-x-6 gap-y-4 rounded-2xl border border-line bg-panel p-5">
      <CoinLogo picture={picture} size={56} />
      <div className="min-w-60 flex-1">
        <h2 className="text-2xl font-normal tracking-tight">
          {normalPool ? `$${symbol} trades in a normal pool` : `$${symbol} is ready for its pool`}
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
          ) : normalPool ? (
            "The liquidity is locked for good in Meteora DAMM v2."
          ) : (
            "Anyone can move it to Meteora DAMM v2. The game pays the fee."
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
          href={liveRaids.explore("account", normalPool ?? pool)}
          target="_blank"
          rel="noreferrer"
          className="flex h-12 items-center rounded-full border border-line px-5 font-semibold hover:border-red"
        >
          See pool
        </a>
        {!normalPool && (
          <button
            onClick={() => run(() => liveRaids.graduate(pool), "Moved to DAMM v2")}
            disabled={isBusy}
            className="relative h-12 rounded-full bg-red px-6 font-semibold text-panel disabled:bg-muted"
          >
            <SnowCap size="button" />
            {isBusy ? "Moving..." : "Move to DAMM v2"}
          </button>
        )}
        {normalPool && coins !== null && coins > 0 && (
          <button
            onClick={() => run(() => liveRaids.sell(pool), "Sold for SOL")}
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
