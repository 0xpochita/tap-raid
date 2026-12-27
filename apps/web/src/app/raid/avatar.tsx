"use client";

import { useEffect, useRef } from "react";
import { avatarName, drawAvatar, loadAvatar } from "./avatars";

type AvatarProps = { avatar: number; size: number; ring: string; hasHat?: boolean };

export function Avatar({ avatar, size, ring, hasHat = false }: AvatarProps) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const pen = canvas?.getContext("2d");
    if (!canvas || !pen) return;
    let isCurrent = true;
    const draw = () => {
      if (!isCurrent) return;
      canvas.width = size * devicePixelRatio;
      canvas.height = size * devicePixelRatio;
      pen.scale(devicePixelRatio, devicePixelRatio);
      drawAvatar(pen, avatar, {
        x: size / 2,
        y: size * (hasHat ? 0.6 : 0.5),
        radius: size * (hasHat ? 0.34 : 0.42),
        ring,
        hasHat,
      });
    };
    loadAvatar(avatar, hasHat).then(draw, draw);
    return () => {
      isCurrent = false;
    };
  }, [avatar, size, ring, hasHat]);

  return (
    <canvas
      ref={ref}
      role="img"
      aria-label={avatarName(avatar)}
      style={{ width: size, height: size }}
    />
  );
}
