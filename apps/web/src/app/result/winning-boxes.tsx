import type { Victory } from "@/application/victory";
import { formatClock } from "../market/format";
import { Avatar } from "../raid/avatar";
import { palette } from "../raid/palette";
import { BotTag } from "../raiders/raider-card";
import { SnowCap } from "../snow/snow-cap";

type Raider = { name: string; avatar: number };
type Moment = { title: string; at: number; detail: string; raider?: Raider };

function momentsOf({ firstBlood, busiest, trapMaster, finalBlow }: Victory): Moment[] {
  return [
    {
      title: "First Blood",
      at: firstBlood.at,
      detail: `First hit, row ${firstBlood.row + 1}`,
      raider: firstBlood,
    },
    {
      title: "Busiest box",
      at: busiest.firstHitAt,
      detail: `Row ${busiest.row + 1}, the crowd together`,
    },
    ...(trapMaster
      ? [
          {
            title: "Trap Master",
            at: trapMaster.at,
            detail: `${trapMaster.traps} traps hit`,
            raider: trapMaster,
          },
        ]
      : []),
    {
      title: "Final blow",
      at: finalBlow.at,
      detail: `Krampus fell in row ${finalBlow.row + 1}`,
      raider: finalBlow,
    },
  ];
}

type WinningBoxesProps = { victory: Victory; onPick: (time: number) => void };

export function WinningBoxes({ victory, onPick }: WinningBoxesProps) {
  return (
    <ul className="grid grid-cols-2 gap-3 pt-2 lg:grid-cols-4">
      {momentsOf(victory).map(({ title, at, detail, raider }) => (
        <li key={title}>
          <button
            onClick={() => onPick(at)}
            aria-label={`Replay ${title} at ${formatClock(at)}`}
            className="group relative flex h-full w-full flex-col rounded-2xl bg-red p-4 pt-6 text-left text-panel transition-transform hover:-translate-y-0.5 motion-reduce:transition-none"
          >
            <SnowCap size="wide" />
            <span className="flex h-14 w-full items-center justify-between gap-2">
              <span className="text-sm">{title}</span>
              {raider ? (
                <Avatar avatar={raider.avatar} size={56} ring={palette.panel} />
              ) : (
                <span className="text-4xl tracking-tight">{victory.busiest.hits}</span>
              )}
            </span>
            <span className="mt-2 flex w-full flex-wrap items-center gap-x-1.5 text-lg leading-tight font-semibold">
              {raider?.name ?? "hits in one box"}
              {raider && <BotTag />}
            </span>
            <span className="mt-1 mb-4 text-sm">{detail}</span>
            <span className="mt-auto inline-flex self-start items-center gap-1.5 rounded-full bg-panel px-3 py-1 text-sm font-semibold text-red">
              <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden className="size-3">
                <path d="M6 4v16l14-8Z" />
              </svg>
              {formatClock(at)}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}
