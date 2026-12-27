"use client";

import { useCallback, useRef, useState } from "react";
import type { LiveRaidState } from "@/application/live-raid";
import { RaidReplay, lengthOf } from "@/application/replay";
import type { Victory } from "@/application/victory";
import { formatClock } from "../market/format";
import { SnowCap } from "../snow/snow-cap";
import { BoxMap } from "./box-map";
import { ReplayBoard } from "./replay-board";
import { WinningBoxes } from "./winning-boxes";

const SPEEDS = [1, 4, 8];
const LEAD_IN = 2;
const TIME_STEP = 0.25;

type ReplayResultProps = { state: LiveRaidState; victory: Victory };

export function ReplayResult({ state, victory }: ReplayResultProps) {
  const seconds = lengthOf(state);
  const [replay] = useState(() => new RaidReplay(state, seconds));
  const [time, setTime] = useState(seconds);
  const [speed, setSpeed] = useState(SPEEDS[1]);
  const [isPlaying, setIsPlaying] = useState(false);
  const boardRef = useRef<HTMLElement>(null);
  const isAtEnd = time >= seconds;

  const followTime = useCallback(
    (now: number, isOver: boolean) => {
      setTime(isOver ? seconds : Math.floor(now / TIME_STEP) * TIME_STEP);
      if (isOver) setIsPlaying(false);
    },
    [seconds],
  );

  const seek = (next: number) => {
    replay.seek(next);
    setTime(next);
  };

  const watchFrom = (moment: number) => {
    seek(Math.max(0, moment - LEAD_IN));
    setIsPlaying(true);
    boardRef.current?.scrollIntoView({ block: "center" });
  };

  const toggle = () => {
    if (isAtEnd) seek(0);
    setIsPlaying(!isPlaying);
  };

  return (
    <>
      <section>
        <h2 className="text-2xl font-normal tracking-tight">Winning boxes</h2>
        <p className="mb-3 text-muted">Tap one to watch it happen.</p>
        <WinningBoxes victory={victory} onPick={watchFrom} />
      </section>

      <section ref={boardRef} aria-label="Replay">
        <h2 className="mb-3 text-2xl font-normal tracking-tight">Replay</h2>
        <div className="overflow-hidden rounded-2xl border border-line bg-panel">
          <ReplayBoard replay={replay} speed={isPlaying ? speed : 0} onProgress={followTime} />
          <div className="flex flex-wrap items-center gap-x-4 gap-y-3 border-t border-line p-3 pt-4 sm:px-4">
            <button
              onClick={toggle}
              className="relative flex h-11 min-w-36 items-center justify-center gap-2 rounded-full bg-red px-5 font-semibold text-panel"
            >
              <SnowCap size="button" />
              <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden className="size-4">
                <path d={isPlaying ? "M6 4h4v16H6zM14 4h4v16h-4z" : "M6 4v16l14-8Z"} />
              </svg>
              {isPlaying ? "Pause" : isAtEnd ? "Watch replay" : "Play"}
            </button>
            <label className="flex min-w-48 flex-1 items-center gap-3 text-sm max-sm:order-last max-sm:w-full">
              <span className="w-9 text-right font-semibold">{formatClock(time)}</span>
              <input
                type="range"
                min={0}
                max={seconds}
                step={TIME_STEP}
                value={time}
                onChange={(event) => seek(Number(event.target.value))}
                aria-label="Replay time"
                aria-valuetext={formatClock(time)}
                className="replay-track h-11 min-w-0 flex-1 cursor-pointer"
              />
              <span className="text-muted">{formatClock(seconds)}</span>
            </label>
            <div role="group" aria-label="Replay speed" className="flex">
              {SPEEDS.map((option) => (
                <button
                  key={option}
                  onClick={() => setSpeed(option)}
                  aria-pressed={option === speed}
                  className="h-11 min-w-11 rounded-full px-2 text-sm font-semibold text-muted hover:text-red aria-pressed:bg-snow aria-pressed:text-ink"
                >
                  {option}x
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section>
        <h2 className="text-2xl font-normal tracking-tight">
          {victory.hits} hits in {victory.boxes.length} boxes
        </h2>
        <p className="mb-3 text-muted">
          Each number is how many taps hit that box. Tap a box to jump there.
        </p>
        <BoxMap victory={victory} dollarsPerSol={state.dollarsPerSol} time={time} onPick={watchFrom} />
      </section>
    </>
  );
}
