"use client";

import { useEffect, useRef } from "react";
import { drawSnowfall } from "./draw-snowfall";

export function Snowfall({ position = "fixed" }: { position?: "fixed" | "absolute" }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const pen = canvas?.getContext("2d");
    if (!canvas || !pen) return;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const resize = new ResizeObserver(() => {
      canvas.width = canvas.clientWidth * devicePixelRatio;
      canvas.height = canvas.clientHeight * devicePixelRatio;
    });
    resize.observe(canvas);
    let frame = requestAnimationFrame(function render(now) {
      const { clientWidth, clientHeight } = canvas;
      pen.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
      pen.clearRect(0, 0, clientWidth, clientHeight);
      if (!motion.matches) drawSnowfall(pen, clientWidth, clientHeight, now / 1000);
      frame = requestAnimationFrame(render);
    });
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
    };
  }, []);

  return (
    <canvas
      ref={ref}
      aria-hidden
      className={`pointer-events-none inset-0 -z-10 size-full ${position}`}
    />
  );
}
