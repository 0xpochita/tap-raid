"use client";

import { AnimatePresence } from "motion/react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Refusal } from "@/application/live-raid";
import { NAME_LENGTH, SYMBOL_LENGTH, cleanSymbol, findLaunchProblem } from "@/domain/launch";
import { picturePath, pictures } from "@/domain/pictures";
import type { Picture } from "@/domain/pictures";
import { LiveRaidError, liveRaids } from "@/infrastructure/http-live-raids";
import { LoginDialog } from "../login/login-dialog";
import { useAccount } from "../login/use-account";
import { CoinLogo } from "../market/coin-logo";
import { BossHealth } from "../market/coin-stats";
import { raidPath } from "../market/format";
import { PoolBadge } from "../market/pool-badge";
import { SnowCap } from "../snow/snow-cap";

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

const COST_SOL = 0.02;

const refusals: Partial<Record<Refusal, string>> = {
  "no-cash": `A launch needs about ${COST_SOL} devnet SOL, and the faucet is empty for now.`,
};

export function LaunchForm() {
  const router = useRouter();
  const { account } = useAccount();
  const [name, setName] = useState("");
  const [symbol, setSymbol] = useState("");
  const [picture, setPicture] = useState<Picture>(pictures[0]);
  const [problem, setProblem] = useState<string | null>(null);
  const [isLaunching, setIsLaunching] = useState(false);
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const launch = async () => {
    setIsLaunching(true);
    try {
      const coin = { name: name.trim(), symbol, picture };
      let { outcome, pool } = await liveRaids.launch(coin);
      if (outcome.status === "refused" && outcome.reason === "no-cash") {
        const gift = await liveRaids.fund();
        if (gift.status === "done") ({ outcome, pool } = await liveRaids.launch(coin));
      }
      if (outcome.status === "done") {
        router.push(raidPath(pool));
        return;
      }
      setProblem(refusals[outcome.reason] ?? "Devnet did not take the launch. Try again.");
    } catch (error) {
      setProblem(
        error instanceof LiveRaidError ? error.message : "The launch was cancelled. Nothing was spent.",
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

        <p role="alert" className="text-sm font-semibold text-red empty:hidden">
          {problem}
        </p>
        <button
          type="submit"
          disabled={isLaunching}
          className="relative h-13 rounded-full bg-red font-semibold text-panel disabled:bg-muted"
        >
          <SnowCap size="wide" />
          {isLaunching ? "Launching on devnet..." : account ? "Launch and start the raid" : "Login to launch"}
        </button>
        <p className="text-sm text-muted">
          Costs about {COST_SOL} test SOL. The name stays on-chain for good, so only use names you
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
          <BossHealth health={1} row={1} />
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
