import { useEffect } from "react";
import type { RefObject } from "react";
import type { RaidControls } from "@/application/raid-session";
import { cellAt, drawBoard, followPrice } from "./draw-board";
import type { View } from "./draw-board";

const LONGEST_FRAME = 0.1;

export function useBoardCanvas(
  canvasRef: RefObject<HTMLCanvasElement | null>,
  viewRef: RefObject<View>,
  advance: (seconds: number, isStill: boolean) => RaidControls,
) {
  useEffect(() => {
    const canvas = canvasRef.current;
    const pen = canvas?.getContext("2d");
    if (!canvas || !pen) return;
    const view = viewRef.current;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");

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
      view.isStill = motion.matches;
      const session = advance(seconds, view.isStill);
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
    };
  }, [canvasRef, viewRef, advance]);
}
