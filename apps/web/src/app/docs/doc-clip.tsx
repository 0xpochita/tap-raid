"use client";

import { useEffect, useRef, useState } from "react";

type DocClipProps = { source: string; label: string; width: number; height: number };

export function DocClip({ source, label, width, height }: DocClipProps) {
  const ref = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const isStopped = useRef(false);

  const play = () =>
    ref.current?.play().catch((error: unknown) => console.warn("The clip did not start", error));

  useEffect(() => {
    const clip = ref.current;
    if (!clip || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const watch = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !isStopped.current) void play();
      else clip.pause();
    });
    watch.observe(clip);
    return () => watch.disconnect();
  }, []);

  return (
    <button
      type="button"
      onClick={() => {
        isStopped.current = isPlaying;
        if (isPlaying) ref.current?.pause();
        else void play();
      }}
      aria-label={`${isPlaying ? "Pause" : "Play"} the clip: ${label}`}
      className="group/clip relative block w-full"
    >
      <video
        ref={ref}
        poster={source.replace(".mp4", ".webp")}
        width={width}
        height={height}
        loop
        muted
        playsInline
        preload="none"
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        className="block h-auto w-full"
      >
        <source src={source.replace(".mp4", "-small.mp4")} media="(max-width: 640px)" type="video/mp4" />
        <source src={source} type="video/mp4" />
      </video>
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
