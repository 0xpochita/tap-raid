import { useCallback, useRef } from "react";
import type { RaidReplay } from "@/application/replay";
import { createView } from "../raid/draw-board";
import type { View } from "../raid/draw-board";
import { useBoardCanvas } from "../raid/use-board-canvas";

type ReplayBoardProps = {
  replay: RaidReplay;
  speed: number;
  onProgress: (time: number, isOver: boolean) => void;
};

export function ReplayBoard({ replay, speed, onProgress }: ReplayBoardProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const viewRef = useRef<View>(createView(replay.session.raid.position));

  const advance = useCallback(
    (seconds: number) => {
      if (speed > 0) {
        replay.advance(seconds * speed);
        onProgress(replay.time, replay.isOver);
      }
      return replay.session;
    },
    [replay, speed, onProgress],
  );
  useBoardCanvas(canvasRef, viewRef, advance);

  return (
    <canvas
      ref={canvasRef}
      role="img"
      aria-label="Replay of the raid board"
      className="block h-105 w-full font-sans sm:h-120"
    />
  );
}
