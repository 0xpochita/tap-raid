import Image from "next/image";
import type { BossMood } from "@/application/raid-session";

export function Boss({ mood }: { mood: BossMood }) {
  return (
    <Image
      src={`/mascots/krampus-${mood}.webp`}
      alt="Krampus"
      width={320}
      height={320}
      unoptimized
      className="size-full object-contain"
    />
  );
}
