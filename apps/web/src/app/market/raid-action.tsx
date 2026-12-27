import Image from "next/image";
import { SnowCap } from "../snow/snow-cap";

function MeteoraMark() {
  return (
    <span className="grid size-7 place-items-center rounded-full bg-panel">
      <Image src="/meteora.svg" alt="" width={15} height={16} unoptimized />
    </span>
  );
}

const shape =
  "inline-flex items-center gap-2 rounded-full pl-1.5 text-sm font-semibold whitespace-nowrap";

export function RaidAction({ isOver = false }: { isOver?: boolean }) {
  if (isOver) {
    return (
      <span className="inline-flex rounded-full bg-[url(/candy-stripe.svg)] p-[3px]">
        <span className={`${shape} h-9 bg-panel pr-3.5 text-ink group-hover:text-red`}>
          <MeteoraMark />
          See result
        </span>
      </span>
    );
  }
  return (
    <span
      className={`${shape} relative h-10.5 bg-red pr-4 text-panel transition-transform group-hover:-translate-y-0.5 motion-reduce:transition-none`}
    >
      <SnowCap size="button" />
      <MeteoraMark />
      Join raid
    </span>
  );
}
