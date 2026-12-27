"use client";

import { useEffect, useRef } from "react";
import type { KeyboardEvent, PointerEvent } from "react";
import type { RaidSession } from "@/application/raid-session";
import { ROWS } from "@/domain/curve";
import { cellAt, drawBoard, followPrice } from "./draw-board";
import type { View } from "./draw-board";
import type { RaidSound } from "./raid-sound";

const LONGEST_FRAME = 0.1;

const moves: Record<string, [number, number]> = {
  ArrowUp: [1, 0],
  ArrowDown: [-1, 0],
  ArrowRight: [0, 1],
  ArrowLeft: [0, -1],
};

type BoardProps = { session: RaidSession; sound: RaidSound };

export function Board({ session, sound }: BoardProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const viewRef = useRef<View>({
    width: 0,
    height: 0,
    camera: 0,
    isStill: false,
    pointer: null,
    target: null,
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    const pen = canvas?.getContext("2d");
    if (!canvas || !pen) return;
    const view = viewRef.current;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    view.camera = session.raid.position;

    const resize = new ResizeObserver(() => {
      view.width = canvas.clientWidth;
      view.height = canvas.clientHeight;
      canvas.width = view.width * devicePixelRatio;
      canvas.height = view.height * devicePixelRatio;
    });
    resize.observe(canvas);

    let last = performance.now();
    let frame = requestAnimationFrame(function render(now) {
      const seconds = Math.min(LONGEST_FRAME, (now - last) / 1000);
      last = now;
      session.advance(seconds);
      view.isStill = motion.matches;
      sound.follow(session, view.isStill);
      if (view.width > 0) {
        followPrice(view, session.raid.position, seconds);
        pen.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
        if (view.pointer) {
          const { x, y } = view.pointer;
          view.target = cellAt(view, session.raid.elapsed, x, y);
        }
        drawBoard(pen, view, session);
      }
      frame = requestAnimationFrame(render);
    });
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      sound.close();
    };
  }, [session, sound]);

  const pointerIn = (event: PointerEvent<HTMLCanvasElement>) => {
    const { left, top } = event.currentTarget.getBoundingClientRect();
    return { x: event.clientX - left, y: event.clientY - top };
  };

  const handleKey = (event: KeyboardEvent) => {
    const view = viewRef.current;
    const { row, column } = session.raid;
    const target =
      view.target && view.target.column >= column ? view.target : { row, column };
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
      column: Math.max(column, target.column + move[1]),
    };
  };

  return (
    <canvas
      ref={canvasRef}
      tabIndex={0}
      role="application"
      aria-label="Raid board. Rows are price, columns are time. Use arrow keys to pick a box and Enter to tap it."
      className="absolute inset-0 size-full cursor-pointer touch-none font-sans outline-offset-[-3px] focus-visible:outline-2 focus-visible:outline-ink"
      onPointerDown={(event) => {
        const { x, y } = pointerIn(event);
        const cell = cellAt(viewRef.current, session.raid.elapsed, x, y);
        if (!cell) return;
        if (cell.column < session.raid.column) session.openBox(cell.row, cell.column);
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
  );
}
