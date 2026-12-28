"use client";

import { useEffect, useRef, useState } from "react";

type DocClipProps = { source: string; label: string; width: number; height: number };

export function DocClip({ source, label, width, height }: DocClipProps) {
  const ref = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);

  const play = () =>
    ref.current?.play().catch((error: unknown) => console.warn("The clip did not start", error));

  useEffect(() => {
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) void play();
  }, []);

  return (
    <button
      type="button"
      onClick={() => (isPlaying ? ref.current?.pause() : play())}
      aria-label={`${isPlaying ? "Pause" : "Play"} the clip: ${label}`}
      className="group/clip relative block w-full"
    >
      <video
        ref={ref}
        src={source}
        poster={source.replace(".mp4", ".webp")}
        width={width}
        height={height}
        loop
        muted
        playsInline
        preload="metadata"
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        className="block h-auto w-full"
      />
      <span
        aria-hidden
        className={`absolute top-3 right-3 rounded-full border border-line bg-panel px-3 py-1 text-sm font-semibold group-hover/clip:opacity-100 group-focus-visible/clip:opacity-100 ${
          isPlaying ? "opacity-0" : ""
        }`}
      >
        {isPlaying ? "Pause" : "Play"}
      </span>
    </button>
  );
}
