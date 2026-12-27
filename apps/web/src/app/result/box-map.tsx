import { formatMarketCap } from "@/application/format-money";
import type { Victory } from "@/application/victory";
import { COLUMN_SECONDS, ROWS, isArmoured, miniCurve } from "@/domain/curve";
import { formatClock } from "../market/format";

const LABEL_EVERY = 4;
const COLUMNS_PER_LABEL = 6;
const FEWEST_COLUMNS = 24;
const BUSY_SHARE = 0.6;
const LIVELY_SHARE = 0.25;

const rows = Array.from({ length: ROWS }, (_, index) => ROWS - 1 - index);

function toneOf(share: number) {
  if (share >= BUSY_SHARE) return "bg-red text-panel";
  if (share >= LIVELY_SHARE) return "bg-red/45 text-ink";
  return "bg-red/20 text-ink";
}

type BoxMapProps = {
  victory: Victory;
  dollarsPerSol: number | null;
  time: number;
  onPick: (time: number) => void;
};

export function BoxMap({ victory, dollarsPerSol, time, onPick }: BoxMapProps) {
  const { boxes, busiest } = victory;
  const columns = Math.max(FEWEST_COLUMNS, victory.columns);
  const progress = Math.min(1, time / (columns * COLUMN_SECONDS));
  const template = { gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` };

  return (
    <div className="rounded-2xl border border-line bg-panel p-4 sm:p-5">
      <div className="overflow-x-auto">
        <div className="flex min-w-190 gap-2">
          <div className="min-w-0 flex-1">
            <div
              className="relative grid overflow-hidden rounded-xl border border-line"
              style={{ ...template, gridTemplateRows: `repeat(${ROWS}, 1.5rem)` }}
            >
              {rows.map((row, line) => (
                <span
                  key={row}
                  aria-hidden
                  className={`border-line not-last:border-b ${isArmoured(row) ? "bg-snow" : ""}`}
                  style={{ gridRow: line + 1, gridColumn: "1 / -1" }}
                />
              ))}
              <span
                aria-hidden
                className="pointer-events-none absolute inset-y-0 w-0.5 -translate-x-1/2 bg-ink"
                style={{ left: `${progress * 100}%` }}
              />
              {boxes.map(({ row, column, hits }) => (
                <button
                  key={`${row}-${column}`}
                  onClick={() => onPick(column * COLUMN_SECONDS)}
                  aria-label={`Replay row ${row + 1} at ${formatClock(column * COLUMN_SECONDS)}, ${hits} hits`}
                  className={`relative m-px grid place-items-center rounded-sm text-[11px] font-semibold outline-offset-0 hover:outline-2 hover:outline-ink ${toneOf(hits / busiest.hits)}`}
                  style={{ gridRow: ROWS - row, gridColumn: column + 1 }}
                >
                  {hits}
                </button>
              ))}
            </div>
            <div aria-hidden className="mt-1.5 grid text-xs text-muted" style={template}>
              {Array.from({ length: Math.ceil(columns / COLUMNS_PER_LABEL) }, (_, index) => (
                <span
                  key={index}
                  className="whitespace-nowrap"
                  style={{ gridColumn: index * COLUMNS_PER_LABEL + 1 }}
                >
                  {formatClock(index * COLUMNS_PER_LABEL * COLUMN_SECONDS)}
                </span>
              ))}
            </div>
          </div>
          <div aria-hidden className="w-12 text-right text-xs text-muted">
            {rows.map((row) => (
              <span key={row} className="block h-6">
                {(row + 1) % LABEL_EVERY === 0 ? formatMarketCap(miniCurve.rowTopValue(row), dollarsPerSol) : ""}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
