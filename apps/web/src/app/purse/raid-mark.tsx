import Image from "next/image";

type RaidMarkProps = { size: number; isOnRed?: boolean };

export const RaidMark = ({ size, isOnRed = false }: RaidMarkProps) => (
  <Image
    src="/raid-token.svg"
    alt=""
    width={size}
    height={size}
    unoptimized
    className={`shrink-0 rounded-full ${isOnRed ? "outline-2 outline-panel" : ""}`}
  />
);
