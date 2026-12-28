"use client";

import Image from "next/image";
import { useState } from "react";

type DocVideoProps = { source: string; label: string; width: number; height: number };

const readVideoId = (source: string) => source.split("/").at(-1) ?? "";

export function DocVideo({ source, label, width, height }: DocVideoProps) {
  const [isOpen, setIsOpen] = useState(false);
  const video = readVideoId(source);

  if (isOpen) {
    return (
      <iframe
        src={`https://www.youtube-nocookie.com/embed/${video}?autoplay=1&rel=0`}
        title={label}
        allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
        allowFullScreen
        className="block w-full"
        style={{ aspectRatio: `${width} / ${height}` }}
      />
    );
  }
  return (
    <button
      type="button"
      onClick={() => setIsOpen(true)}
      aria-label={`Play the video: ${label}`}
      className="group/video relative block w-full"
    >
      <Image
        src={`/docs/${video}.webp`}
        alt=""
        width={width}
        height={height}
        unoptimized
        className="block h-auto w-full"
      />
      <span
        aria-hidden
        className="absolute top-1/2 left-1/2 grid size-16 -translate-1/2 place-items-center rounded-full border border-line bg-panel text-red group-hover/video:bg-red group-hover/video:text-panel sm:size-20"
      >
        <svg viewBox="0 0 24 24" fill="currentColor" className="ml-1 size-8 sm:size-10">
          <path d="M7 4.500v15l12-7.500z" />
        </svg>
      </span>
    </button>
  );
}
