"use client";

import { useReducedMotion } from "motion/react";
import { useCallback, useRef, useState } from "react";
import type { LiveRaidState } from "@/application/live-raid";
import { RaidReplay } from "@/application/replay";
import { ReplayBoard } from "../result/replay-board";

const FIRST_SECOND = 40;
const SPEED = 3;
const PAUSE_AT_END = 4_000;

export function RaidBackdrop({ raid }: { raid: LiveRaidState }) {
  const isStill = useReducedMotion();
  const [replay] = useState(() => new RaidReplay(raid, FIRST_SECOND));
  const endedAt = useRef<number | null>(null);

  const startAgain = useCallback(
    (_: number, isOver: boolean) => {
      if (!isOver) return;
      endedAt.current ??= performance.now();
      if (performance.now() - endedAt.current < PAUSE_AT_END) return;
      endedAt.current = null;
      replay.seek(0);
    },
    [replay],
  );

  return (
    <ReplayBoard
      replay={replay}
      speed={isStill ? 0 : SPEED}
      onProgress={startAgain}
      label={`Replay of the $${raid.symbol} raid. Santa follows the price while raiders buy`}
      className="h-full"
      isCalm
    />
  );
}
