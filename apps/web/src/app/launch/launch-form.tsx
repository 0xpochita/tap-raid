"use client";

import { AnimatePresence } from "motion/react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { formatMoney } from "@/application/format-money";
import type { Refusal } from "@/application/live-raid";
import { miniCurve } from "@/domain/curve";
import {
  NAME_LENGTH,
  OPENING_ROWS,
  SYMBOL_LENGTH,
  cleanSymbol,
  findLaunchProblem,
  launchCost,
  planOpeningBuy,
} from "@/domain/launch";
import { networkLabels } from "@/domain/network";
import { picturePath, pictures } from "@/domain/pictures";
import type { Picture } from "@/domain/pictures";
import { LoginError } from "@/application/account";
import { LiveRaidError } from "@/infrastructure/http-live-raids";
import { LoginDialog } from "../login/lazy-login-dialog";
import { useAccount } from "../login/use-account";
import { CoinLogo } from "../market/coin-logo";
import { BossHealth } from "../market/coin-stats";
import { pathsOn } from "../market/format";
import { PoolBadge } from "../market/pool-badge";
import { useNetwork, useRaids } from "../network";
import { SnowCap } from "../snow/snow-cap";
import { NetworkTag } from "./network-tag";

const settings = [
  ["Starting value", "0.09 SOL"],
  ["Finish value", "0.9 SOL"],
  ["Raised to beat the boss", "0.2532 SOL"],
  ["Price rows", "16, four with ice armour"],
  ["Launch fee", "20% down to 1% in 3 minutes"],
  ["Move to a normal pool", "No extra fee, liquidity locked"],
];

const field =
  "h-12 w-full rounded-xl border border-line bg-snow px-4 text-base text-ink placeholder:text-muted";

const opening = planOpeningBuy(miniCurve);
const openingCost = formatMoney(opening.spent, "SOL");

function explainRefusal(reason: Refusal, hasOpeningBuy: boolean, money: string) {
  if (reason === "cancelled") return "You did not approve the launch. Nothing was spent.";
  if (reason === "unconfirmed") {
    return "No confirmation yet. Look at your wallet before you launch again.";
  }
  if (reason !== "no-cash") return "Solana did not take the launch. Try again.";
  const cost = formatMoney(launchCost(miniCurve, hasOpeningBuy), "SOL");
  const advice = hasOpeningBuy ? `Turn off the opening buy or add ${money}.` : `Add ${money} first.`;
  return `This launch needs about ${cost}. ${advice}`;
}

export function LaunchForm() {
  const router = useRouter();
  const network = useNetwork();
  const raids = useRaids();
  const isDemo = network === "devnet";
  const money = isDemo ? "test SOL" : "SOL";
  const { account } = useAccount();
  const [name, setName] = useState("");
  const [symbol, setSymbol] = useState("");
  const [picture, setPicture] = useState<Picture>(pictures[0]);
  const [hasOpeningBuy, setHasOpeningBuy] = useState(isDemo);
  const [problem, setProblem] = useState<string | null>(null);
  const [isLaunching, setIsLaunching] = useState(false);
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const place = `on ${networkLabels[network]}`;
  const progress = isDemo ? `Launching ${place}...` : "Approve it in your wallet...";
  const invitation = account ? `Launch ${place}` : `Login to launch ${place}`;
  const buttonText = isLaunching ? progress : invitation;

  const launch = async () => {
    setIsLaunching(true);
    try {
      const coin = { name: name.trim(), symbol, picture, hasOpeningBuy };
      let { outcome, pool } = await raids.launch(coin);
      if (isDemo && outcome.status === "refused" && outcome.reason === "no-cash") {
        const gift = await raids.fund();
        if (gift.status === "done") ({ outcome, pool } = await raids.launch(coin));
      }
      if (outcome.status === "done") {
        router.push(pathsOn(network).raid(pool));
        return;
      }
      setProblem(explainRefusal(outcome.reason, hasOpeningBuy, money));
    } catch (error) {
      setProblem(
        error instanceof LiveRaidError || error instanceof LoginError
          ? error.message
          : "No answer. Look at your wallet before you launch again.",
      );
    }
    setIsLaunching(false);
  };

  return (
    <div className="grid items-start gap-6 md:grid-cols-[1fr_20rem]">
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          const found = findLaunchProblem({ name, symbol }, []);
          setProblem(found);
          if (found) return;
          if (account) void launch();
          else setIsLoggingIn(true);
        }}
        className="relative flex flex-col gap-5 rounded-3xl border border-line bg-panel p-5 pt-10 sm:p-7 sm:pt-11"
      >
        <SnowCap />
        <NetworkTag network={network} />
        <div className="grid gap-4 sm:grid-cols-[1fr_11rem]">
          <label className="flex flex-col gap-1.5 text-sm font-semibold">
            Coin name
            <input
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                setProblem(null);
              }}
              maxLength={NAME_LENGTH}
              placeholder="Snow Fox"
              autoComplete="off"
              className={field}
            />
          </label>
          <label className="flex flex-col gap-1.5 text-sm font-semibold">
            Ticker
            <input
              value={symbol}
              onChange={(event) => {
                setSymbol(cleanSymbol(event.target.value));
                setProblem(null);
              }}
              maxLength={SYMBOL_LENGTH + 1}
              placeholder="FOX"
              autoComplete="off"
              className={field}
            />
          </label>
        </div>

        <fieldset>
          <legend className="mb-1.5 text-sm font-semibold">Picture</legend>
          <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
            {pictures.map((choice) => (
              <button
                key={choice}
                type="button"
                onClick={() => setPicture(choice)}
                aria-label={choice}
                aria-pressed={choice === picture}
                className="grid aspect-square place-items-center rounded-2xl border-2 border-transparent hover:border-line aria-pressed:border-red"
              >
                <CoinLogo picture={picturePath(choice)} size={48} />
              </button>
            ))}
          </div>
        </fieldset>

        <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-line p-4 hover:border-red">
          <input
            type="checkbox"
            checked={hasOpeningBuy}
            onChange={(event) => {
              setHasOpeningBuy(event.target.checked);
              setProblem(null);
            }}
            className="mt-0.5 size-5 shrink-0 accent-red"
          />
          <span className="text-sm">
            <span className="block font-semibold">Opening buy, {openingCost}</span>
            <span className="block text-pretty text-muted">
              You buy the first {OPENING_ROWS} rows, so raiders can also set boxes below Santa from
              the first second. The coins are yours, and everyone sees this buy on the board.
            </span>
          </span>
        </label>

        <p role="alert" className="text-sm font-semibold text-red empty:hidden">
          {problem}
        </p>
        <button
          type="submit"
          disabled={isLaunching}
          className="relative h-13 rounded-full bg-red font-semibold text-panel disabled:bg-muted"
        >
          <SnowCap size="wide" />
          {buttonText}
        </button>
        <p className="text-sm text-muted">
          Costs about {formatMoney(launchCost(miniCurve, hasOpeningBuy), "SOL")} in{" "}
          {isDemo ? "test money" : "real money"}. The name stays on-chain for good, so only use names you
          have the right to use. The clock starts right away.
        </p>
      </form>

      <aside className="flex flex-col gap-4">
        <section
          aria-label="Coin preview"
          className="relative flex flex-col gap-4 rounded-2xl border border-line bg-panel p-4 pt-9"
        >
          <SnowCap />
          <div className="flex items-center gap-3">
            <CoinLogo picture={picturePath(picture)} size={52} hasHat />
            <div className="min-w-0 flex-1">
              <h2 className="truncate font-semibold">{name.trim() || "Coin name"}</h2>
              <p className="truncate text-sm text-muted">${symbol || "TICKER"}, not started</p>
            </div>
            <span className="self-start">
              <PoolBadge kind="DBC" />
            </span>
          </div>
          <BossHealth
            health={hasOpeningBuy ? 1 - opening.raised / miniCurve.target : 1}
            row={hasOpeningBuy ? OPENING_ROWS + 1 : 1}
          />
        </section>
        <section className="rounded-2xl border border-line bg-panel p-4">
          <h2 className="mb-1 font-semibold">Raid settings</h2>
          <dl className="divide-y divide-line text-sm">
            {settings.map(([label, value]) => (
              <div key={label} className="flex justify-between gap-4 py-2">
                <dt className="text-muted">{label}</dt>
                <dd className="text-right">{value}</dd>
              </div>
            ))}
          </dl>
          <p className="pt-2 text-xs text-muted">Every raid uses the same rules for now.</p>
        </section>
      </aside>
      <AnimatePresence>
        {isLoggingIn && <LoginDialog key="login" onClose={() => setIsLoggingIn(false)} />}
      </AnimatePresence>
    </div>
  );
}
