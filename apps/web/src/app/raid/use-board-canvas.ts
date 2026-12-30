import { useEffect } from "react";
import type { RefObject } from "react";
import type { BoardScene } from "@/application/raid-board";
import { cellAt, drawBoard, followPrice } from "./draw-board";
import type { View } from "./draw-board";

const LONGEST_FRAME = 0.1;
const SHARPEST = 2;
const CALM_FRAME = 1000 / 30 - 4;
const ACTION_SECONDS = 4;

function isBusy(view: View, { raid }: BoardScene) {
  const isRecent = (at: number) => raid.elapsed - at < ACTION_SECONDS && at <= raid.elapsed;
  return (
    view.pointer !== null ||
    Math.abs(view.zoomOut - view.shownZoomOut) > 0.01 ||
    raid.isDefeated ||
    isRecent(raid.lastSaleAt) ||
    raid.taps.some((tap) => isRecent(tap.placedAt) || isRecent(tap.touchedAt) || isRecent(tap.settledAt))
  );
}

export function useBoardCanvas(
  canvasRef: RefObject<HTMLCanvasElement | null>,
  viewRef: RefObject<View>,
  advance: (seconds: number, isStill: boolean) => BoardScene,
  isAlwaysCalm = false,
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
    });
    let isVisible = true;
    const watch = new IntersectionObserver(([entry]) => {
      isVisible = entry.isIntersecting;
    });
    const fitCanvas = (density: number) => {
      const [width, height] = [view.width, view.height].map((side) => Math.floor(side * density));
      if (canvas.width !== width) canvas.width = width;
      if (canvas.height !== height) canvas.height = height;
    };
    resize.observe(canvas);
    watch.observe(canvas);

    let last = performance.now();
    let isCalm = false;
    let frame = requestAnimationFrame(function render(now) {
      if (isCalm && !view.pointer && now - last < CALM_FRAME) {
        frame = requestAnimationFrame(render);
        return;
      }
      const seconds = Math.min(LONGEST_FRAME, (now - last) / 1000);
      last = now;
      view.isStill = motion.matches;
      const session = advance(seconds, view.isStill);
      isCalm = isAlwaysCalm || !isBusy(view, session);
      if (view.width > 0 && isVisible) {
        const density = Math.min(SHARPEST, devicePixelRatio);
        fitCanvas(density);
        followPrice(view, session.raid.position, seconds);
        pen.setTransform(density, 0, 0, density, 0, 0);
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
      watch.disconnect();
    };
  }, [canvasRef, viewRef, advance, isAlwaysCalm]);
}
