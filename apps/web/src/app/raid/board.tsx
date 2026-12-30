"use client";

import { useCallback, useEffect, useRef } from "react";
import type { KeyboardEvent, PointerEvent } from "react";
import type { RaidControls } from "@/application/raid-board";
import { ROWS, firstOpenColumn } from "@/domain/curve";
import { cellAt, createView } from "./draw-board";
import type { View } from "./draw-board";
import { Snowfall } from "../snow/snowfall";
import type { RaidSound } from "./raid-sound";
import { useBoardCanvas } from "./use-board-canvas";

const CONTROLS_HEIGHT = 80;

const moves: Record<string, [number, number]> = {
  ArrowUp: [1, 0],
  ArrowDown: [-1, 0],
  ArrowRight: [0, 1],
  ArrowLeft: [0, -1],
};

type BoardProps = { session: RaidControls; sound: RaidSound };

export function Board({ session, sound }: BoardProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const viewRef = useRef<View>(createView(session.raid.position, CONTROLS_HEIGHT));

  const advance = useCallback(
    (seconds: number, isStill: boolean) => {
      session.advance(seconds);
      sound.follow(session, isStill);
      return session;
    },
    [session, sound],
  );
  useBoardCanvas(canvasRef, viewRef, advance);
  useEffect(() => () => sound.close(), [sound]);

  const pointerIn = (event: PointerEvent<HTMLCanvasElement>) => {
    const { left, top } = event.currentTarget.getBoundingClientRect();
    return { x: event.clientX - left, y: event.clientY - top };
  };

  const handleKey = (event: KeyboardEvent) => {
    const view = viewRef.current;
    const { row, elapsed } = session.raid;
    const open = firstOpenColumn(elapsed);
    const target =
      view.target && view.target.column >= open ? view.target : { row, column: open };
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      session.tap(target.row, target.column);
    }
    const move = moves[event.key];
    if (!move) return;
    event.preventDefault();
    view.pointer = null;
    view.target = {
      row: Math.min(ROWS - 1, Math.max(0, target.row + move[0])),
      column: Math.max(open, target.column + move[1]),
    };
  };

  return (
    <>
      <Snowfall position="absolute" />
      <canvas
        ref={canvasRef}
        tabIndex={0}
        role="application"
        aria-label="Raid board. Rows are price, columns are time. Use arrow keys to pick a box and Enter to tap it. Tap your own box again to cancel it."
        className="absolute inset-0 size-full cursor-pointer touch-none font-sans outline-offset-[-3px] focus-visible:outline-2 focus-visible:outline-ink"
        onPointerDown={(event) => {
          const { x, y } = pointerIn(event);
          const cell = cellAt(viewRef.current, session.raid.elapsed, x, y);
          if (!cell) return;
          if (session.isAiming) session.tap(cell.row, cell.column);
          else if (cell.column < session.raid.column) session.openBox(cell.row, cell.column);
          else session.tap(cell.row, cell.column);
        }}
        onPointerMove={(event) => {
          if (event.pointerType === "mouse") {
            viewRef.current.pointer = pointerIn(event);
          }
        }}
        onPointerLeave={() => {
          viewRef.current.pointer = null;
          viewRef.current.target = null;
        }}
        onKeyDown={handleKey}
      />
    </>
  );
}
