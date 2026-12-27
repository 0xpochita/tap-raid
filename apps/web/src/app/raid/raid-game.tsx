"use client";

import { useState, useSyncExternalStore } from "react";
import { RaidSession } from "@/application/raid-session";
import { ROWS } from "@/domain/curve";
import { Board } from "./board";
import { Boss } from "./boss";
import { formatTokens } from "./draw-board";
import { Avatar } from "./avatar";
import { palette } from "./palette";
import { RaidSound } from "./raid-sound";
import { Result } from "./result";

const FIRST_SEED = 7;

const isTappable = (target: EventTarget) =>
  target instanceof Element && target.closest("button:enabled, canvas") !== null;

const clock = (seconds: number) => {
  const whole = Math.ceil(seconds);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
};

export function RaidGame() {
  const [session] = useState(() => new RaidSession(FIRST_SEED, 14));
  const [sound] = useState(() => new RaidSound());
  const [isMuted, setIsMuted] = useState(false);
  const snapshot = useSyncExternalStore(
    session.subscribe,
    session.getSnapshot,
    session.getSnapshot,
  );
  const { wallet, mood, health, fee, chain } = snapshot;
  const canPay = wallet.cash >= 1;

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
      <Board session={session} sound={sound} />

      <header className="pointer-events-none absolute inset-x-3 top-3 z-10 flex flex-col-reverse gap-2 sm:inset-x-5 sm:top-5 sm:flex-row sm:items-start sm:justify-between">
        <section className="flex items-center gap-3 rounded-2xl border border-line bg-panel p-3 sm:w-80">
          <div className="size-11 shrink-0">
            <Boss mood={mood} />
          </div>
          <div className="min-w-0 flex-1 text-xs">
            <div className="flex items-baseline justify-between">
              <h1 className="text-sm font-semibold">Krampus</h1>
              <p className="text-muted">
                Row {snapshot.row}/{ROWS}
              </p>
            </div>
            <div
              role="progressbar"
              aria-label="Boss health"
              aria-valuenow={Math.round(health * 100)}
              className="my-1.5 h-1.5 overflow-hidden rounded-full bg-line"
            >
              <div
                className="h-full rounded-full bg-red transition-[width] duration-150"
                style={{ width: `${health * 100}%` }}
              />
            </div>
            <div className="flex justify-between">
              <p>{Math.ceil(health * 100)}% HP</p>
              <p className="text-ink">Shield fee {(fee * 100).toFixed(1)}%</p>
              <p className="text-muted">
                {snapshot.secondsLeft > 0 ? clock(snapshot.secondsLeft) : "Overtime"}
              </p>
            </div>
          </div>
        </section>
        <div className="flex items-center justify-between gap-2">
          <p className="rounded-full border border-red bg-panel px-4 py-2 text-xs font-semibold text-red">
            SIMULATION: no real money
          </p>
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

      {mood === "defeated" ? (
        <Result snapshot={snapshot} onRestart={() => session.restart()} />
      ) : (
        <footer className="pointer-events-none absolute inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-10 grid grid-cols-[1fr_auto] items-end gap-2 sm:inset-x-5 sm:bottom-5 sm:grid-cols-[1fr_auto_1fr]">
          <button
            onClick={() => session.openRaider(0)}
            aria-label="Change avatar"
            className="pointer-events-auto flex h-13 items-center gap-2 justify-self-start rounded-full border border-line bg-panel pr-4 pl-2 text-left text-xs hover:border-red"
          >
            <Avatar avatar={snapshot.avatar} size={40} ring={palette.red} hasHat />
            <span>
              <span className="block text-sm font-semibold">${wallet.cash.toFixed(2)}</span>
              <span className="text-muted">
                {wallet.hits} hit, {wallet.misses} miss
              </span>
            </span>
          </button>

          <div className="order-last col-span-2 flex flex-col items-center gap-2 max-sm:order-first sm:order-none sm:col-span-1">
            {chain >= 3 && <p className="text-xl font-semibold">Chain x{chain}</p>}
            <p
              role="status"
              className="rounded-full border border-line bg-panel px-4 py-1.5 text-sm empty:hidden"
            >
              {snapshot.notice ||
                (snapshot.hasTapped ? "" : "Tap a box. Miss = no purchase.")}
            </p>
            <button
              onClick={() => (canPay ? session.strike() : session.topUp())}
              className="pointer-events-auto flex h-13 w-full items-center justify-center gap-3 rounded-full bg-red px-8 font-semibold text-panel hover:bg-red/85 sm:w-72"
            >
              {canPay ? "Strike $1" : "Top up $20"}
              <span className="text-sm font-medium">
                {canPay ? `min ${formatTokens(snapshot.strikeMinimum)}` : "free test dollars"}
              </span>
            </button>
          </div>

          <button
            onClick={() => session.sellAll()}
            disabled={wallet.tokens === 0}
            className="pointer-events-auto h-13 justify-self-end rounded-full border border-line bg-panel px-5 text-sm font-semibold hover:border-red disabled:text-muted disabled:hover:border-line"
          >
            Sell all
            <span className="ml-2 font-medium text-muted">${wallet.value.toFixed(2)}</span>
          </button>
        </footer>
      )}
    </main>
  );
}
