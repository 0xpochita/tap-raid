import Link from "next/link";
import { AnimatePresence } from "motion/react";
import { useCallback, useState, useSyncExternalStore } from "react";
import type { ReactNode } from "react";
import {
  formatAmount,
  formatGain,
  formatMoney,
  formatMultiple,
  formatShare,
} from "@/application/format-money";
import type { LiveRaidState } from "@/application/live-raid";
import { PLAYER } from "@/application/raid-board";
import type { RaidControls } from "@/application/raid-board";
import { ROWS } from "@/domain/curve";
import { formatClock, pathsOn } from "../market/format";
import { CoinLogo } from "../market/coin-logo";
import { NetworkBadge } from "../market/network-badge";
import { PoolBadge } from "../market/pool-badge";
import { PopUp } from "../motion";
import { PhosphorIcon } from "../phosphor-icons";
import { useNetwork } from "../network";
import { CurrencyMark } from "../purse/currency-mark";
import { SnowCap } from "../snow/snow-cap";
import { raidTourOn } from "../tour/steps";
import { Tour } from "../tour/tour";
import { useTour } from "../tour/use-tour";
import { Board } from "./board";
import { Boss } from "./boss";
import { Avatar } from "./avatar";
import { palette } from "./palette";
import type { RaidSound } from "./raid-sound";
import { SocialPanel } from "./social-panel";
import { TapSizePicker } from "./tap-size";

const isTappable = (target: EventTarget) =>
  target instanceof Element && target.closest("button:enabled, canvas") !== null;

type RaidScreenProps = {
  session: RaidControls;
  sound: RaidSound;
  coin: Pick<LiveRaidState, "symbol" | "name" | "picture">;
  onFund: () => void;
  result: ReactNode;
  invitation: { action: string; hint: string };
};

export function RaidScreen({
  session, sound, coin, onFund, result, invitation,
}: RaidScreenProps) {
  const network = useNetwork();
  const [isMuted, setIsMuted] = useState(false);
  const [zoomOut, setZoomOut] = useState(0);
  const changeZoom = useCallback(
    (change: number) => setZoomOut((current) => Math.min(1, Math.max(0, current + change))),
    [],
  );
  const snapshot = useSyncExternalStore(
    session.subscribe,
    session.getSnapshot,
    session.getSnapshot,
  );

  const { wallet, mood, health, fee, chain, social, size, inTraps } = snapshot;
  const tour = useTour("raid");
  const { unit } = session.raid.curve.stakes;
  const multiple = formatMultiple(snapshot.strikeMultiple);
  const worth = formatMoney(size * snapshot.strikeMultiple, unit);
  const lesson = `${multiple} means ${formatMoney(size, unit)} becomes ${worth} if the boss falls`;
  const message = snapshot.notice || (snapshot.hasTapped || snapshot.isAiming ? "" : lesson);
  const { sale } = wallet;
  const hasCoins = wallet.tokens >= 1;
  const { exit, isAiming } = snapshot;
  const canPay = wallet.cash >= size;

  return (
    <main
      className="relative h-dvh w-full overflow-hidden tabular-nums"
      onPointerDownCapture={(event) => {
        sound.unlock();
        if (isTappable(event.target)) sound.click();
      }}
      onPointerUpCapture={() => sound.unlock()}
      onKeyDownCapture={(event) => {
        sound.unlock();
        const isPress = event.key === "Enter" || event.key === " ";
        if (isPress && !event.repeat && isTappable(event.target)) sound.click();
      }}
    >
      <Board
        session={session}
        sound={sound}
        zoomOut={snapshot.isAiming ? 1 : zoomOut}
        onZoom={changeZoom}
      />
      <SocialPanel social={social} wallet={wallet} session={session} unit={unit} onFund={onFund} />

      <header className="pointer-events-none absolute inset-x-2 top-3 z-10 flex flex-wrap items-start gap-1.5 sm:gap-2 sm:inset-x-5 sm:top-5">
        <Link
          href={pathsOn(network).home}
          aria-label={`Leave the ${coin.name} raid`}
          className="pointer-events-auto flex h-11 items-center gap-1.5 rounded-full border border-line bg-panel pr-3 pl-2 text-sm font-semibold hover:border-red"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="size-4">
            <path d="m15 5-7 7 7 7" />
          </svg>
          <span className="max-sm:hidden">
            <CoinLogo picture={coin.picture} size={28} />
          </span>
          ${coin.symbol}
        </Link>
        <section
          data-tour="boss"
          className={`order-last flex w-full items-center gap-3 rounded-2xl border border-line bg-panel p-3 sm:order-none sm:w-80 ${
            mood === "defeated" ? "max-sm:hidden" : ""
          }`}
        >
          <div className="size-11 shrink-0">
            <Boss mood={mood} />
          </div>
          <div className="min-w-0 flex-1 text-xs">
            <div className="flex items-center justify-between">
              <h1 className="text-sm font-semibold">Boss: Krampus</h1>
              <PoolBadge kind="DBC" />
              <p className="text-muted">
                Row {snapshot.row}/{ROWS}
              </p>
            </div>
            <div
              role="progressbar"
              aria-label="Boss health"
              aria-valuenow={Math.round(health * 100)}
              className="my-1.5 h-2 overflow-hidden rounded-full bg-line"
            >
              <div
                className="h-full rounded-full bg-[url(/candy-stripe.svg)] transition-[width] duration-150"
                style={{ width: `${(health * 100).toFixed(1)}%` }}
              />
            </div>
            <div className="flex justify-between">
              <p>{Math.ceil(health * 100)}% HP</p>
              <p className="text-ink">Shield fee {(fee * 100).toFixed(1)}%</p>
              <p className="text-muted">
                {snapshot.secondsLeft > 0 ? formatClock(Math.ceil(snapshot.secondsLeft)) : "Overtime"}
              </p>
            </div>
          </div>
        </section>
        <div className="ml-auto flex items-center gap-2">
          <NetworkBadge />
          <button
            onClick={() => setZoomOut(zoomOut > 0 ? 0 : 1)}
            aria-label={zoomOut > 0 ? "Come closer" : "Show all rows"}
            aria-pressed={zoomOut > 0}
            className="pointer-events-auto grid size-11 place-items-center rounded-full border border-line bg-panel hover:border-red aria-pressed:border-red aria-pressed:text-red"
          >
            <PhosphorIcon name={zoomOut > 0 ? "zoomIn" : "zoomOut"} />
          </button>
          <button
            onClick={tour.open}
            aria-label="Show the guide"
            className="pointer-events-auto grid size-11 place-items-center rounded-full border border-line bg-panel text-lg font-semibold hover:border-red"
          >
            ?
          </button>
          <button
            onClick={() => {
              sound.mute(!isMuted);
              setIsMuted(!isMuted);
            }}
            aria-label="Mute sound"
            aria-pressed={isMuted}
            className="pointer-events-auto grid size-11 place-items-center rounded-full border border-line bg-panel text-ink hover:border-red"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="size-5">
              <path d="M4 9v6h4l5 4V5L8 9Z" fill="currentColor" />
              <path d={isMuted ? "m17 9 5 6m0-6-5 6" : "M17 9a4 4 0 0 1 0 6m2.5-9a8 8 0 0 1 0 12"} />
            </svg>
          </button>
        </div>
      </header>

      <AnimatePresence>{mood === "defeated" && result}</AnimatePresence>
      {mood !== "defeated" && (
        <footer className="pointer-events-none absolute inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-10 grid grid-cols-[1fr_auto] items-end gap-2 sm:inset-x-5 sm:bottom-5 md:grid-cols-[1fr_auto_1fr]">
          <button
            onClick={() => session.openRaider(PLAYER)}
            aria-label="View your profile"
            className="pointer-events-auto flex h-13 items-center gap-2 justify-self-start rounded-full border border-line bg-panel pr-4 pl-2 text-left text-xs hover:border-red"
          >
            <Avatar avatar={snapshot.avatar} size={46} ring={palette.red} hasHat />
            <span>
              <span className="flex items-center gap-1.5 text-sm font-semibold whitespace-nowrap">
                <CurrencyMark currency="SOL" size={16} />
                {formatAmount(wallet.cash, unit)}
                {unit === "SOL" && <span className="max-sm:hidden">SOL</span>}
              </span>
              <span className="whitespace-nowrap text-muted">
                {wallet.hits} hit<span className="max-sm:hidden">, {wallet.misses} miss</span>
              </span>
            </span>
          </button>

          <div className="order-last col-span-2 flex flex-col items-center gap-2 max-md:order-first md:order-none md:col-span-1">
            <PopUp isShown={chain >= 3}>
              <p className="rounded-full border border-red bg-panel px-4 py-1 font-semibold text-red">
                Chain x{chain}
              </p>
            </PopUp>
            <div role="status">
              <PopUp isShown={message !== ""} id={snapshot.notice || "lesson"}>
                <p className="rounded-full border border-line bg-panel px-4 py-1.5 text-center text-sm">
                  {message}
                  {snapshot.receipt && (
                    <a
                      href={snapshot.receipt}
                      target="_blank"
                      rel="noreferrer"
                      className="pointer-events-auto ml-2 font-semibold text-red underline"
                    >
                      View
                    </a>
                  )}
                </p>
              </PopUp>
            </div>
            <PopUp isShown={inTraps > 0}>
              <button
                onClick={() => session.cancelTraps()}
                className="pointer-events-auto rounded-full border border-red bg-panel px-4 py-1.5 text-sm font-semibold text-red hover:bg-red hover:text-panel"
              >
                {formatMoney(inTraps, unit)} in traps. Take back
              </button>
            </PopUp>
            <PopUp isShown={hasCoins} id={isAiming ? "aim" : exit ? "set" : "idle"}>
              <button
                data-tour="auto-sell"
                onClick={() => (exit && !isAiming ? session.removeExit() : session.aim())}
                className={`pointer-events-auto rounded-full border px-4 py-1.5 text-sm font-semibold ${
                  isAiming
                    ? "border-ink bg-ink text-panel"
                    : "border-line bg-panel hover:border-red hover:text-red"
                }`}
              >
                {isAiming
                  ? "Tap a row to sell there. Cancel"
                  : exit
                    ? `Auto sell in row ${exit.row + 1}, ${formatShare(exit.share)}. Remove`
                    : "Set an auto sell"}
              </button>
            </PopUp>
            <div className="flex w-full gap-2">
              <TapSizePicker size={size} session={session} />
              <button
                data-tour="strike"
                onClick={() => (canPay ? session.strike() : onFund())}
                className="pointer-events-auto relative flex h-13 flex-1 items-center justify-center gap-3 rounded-full bg-red px-5 font-semibold max-sm:flex-col max-sm:gap-0 max-sm:leading-tight whitespace-nowrap text-panel md:w-64 md:flex-none lg:w-72"
              >
                <SnowCap size="wide" />
                {canPay ? `Strike ${formatMoney(size, unit)}` : invitation.action}
                <span className="text-xs font-medium sm:text-sm">
                  {canPay
                    ? `${multiple} if the boss falls`
                    : invitation.hint}
                </span>
              </button>
            </div>
          </div>

          <div className="pointer-events-auto flex gap-2 justify-self-end">
            <button
              onClick={() => session.openRaiders()}
              aria-label="See raiders"
              className="grid size-13 place-items-center rounded-full border border-line bg-panel hover:border-red"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="size-5">
                <circle cx="9" cy="8" r="3.5" />
                <path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.800a3.5 3.5 0 0 1 0 6.400M18.5 14.500a6.5 6.5 0 0 1 3 5.5" />
              </svg>
            </button>
            <button
              data-tour="sell"
              onClick={() => session.sellAll()}
              disabled={!hasCoins}
              className="group pointer-events-auto h-13 rounded-full bg-[url(/candy-stripe.svg)] p-[3px] text-sm font-semibold disabled:bg-line disabled:bg-none"
            >
              <span className="flex h-full flex-col justify-center rounded-full bg-panel px-4.5 text-left leading-tight group-enabled:group-hover:text-red group-disabled:text-muted whitespace-nowrap">
                <span>
                  {hasCoins ? `Sell for ${formatAmount(sale.value, unit)}` : "Sell"}
                  {hasCoins && unit === "SOL" && <span className="max-sm:hidden"> SOL</span>}
                </span>
                <span className={`text-xs ${sale.gain < 0 || !hasCoins ? "text-muted" : "text-ink"}`}>
                  {hasCoins ? (
                    <>
                      <span className="max-sm:hidden">{formatGain(sale.gain, unit)} </span>
                      <span className="sm:hidden">{sale.gain < 0 ? "Loss" : "Profit"} </span>
                      ({formatShare(sale.share)})
                    </>
                  ) : (
                    "No coins yet"
                  )}
                </span>
              </span>
            </button>
          </div>
        </footer>
      )}
      <span
        aria-hidden
        data-tour="board"
        className="pointer-events-none absolute top-1/2 left-2 h-64 w-4/5 -translate-y-1/2 sm:left-[30%] sm:w-[42%]"
      />
      <AnimatePresence>
        {tour.isOpen && mood !== "defeated" && (
          <Tour key="tour" steps={raidTourOn(network)} onClose={tour.close} />
        )}
      </AnimatePresence>
    </main>
  );
}
