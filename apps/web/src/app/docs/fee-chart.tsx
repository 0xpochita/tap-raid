"use client";

import { useState } from "react";
import { COLUMN_SECONDS, FEE_COLUMNS, feeAt } from "@/domain/curve";
import { formatClock } from "../market/format";

const SHOWN_COLUMNS = FEE_COLUMNS + 6;
const PLOT = { left: 52, right: 700, top: 24, bottom: 250 };
const HIGHEST = 0.2;
const LEVELS = [0, 0.05, 0.1, 0.15, 0.2];
const MINUTES = [0, 60, 120, 180];

const xOf = (column: number) =>
  PLOT.left + (column / SHOWN_COLUMNS) * (PLOT.right - PLOT.left);
const yOf = (fee: number) => PLOT.bottom - (fee / HIGHEST) * (PLOT.bottom - PLOT.top);
const percentOf = (fee: number) => `${(fee * 100).toFixed(1)}%`;

const steps = Array.from(
  { length: SHOWN_COLUMNS },
  (_, column) => `${xOf(column)} ${yOf(feeAt(column))}H${xOf(column + 1)}`,
);

export function FeeChart() {
  const [column, setColumn] = useState<number | null>(null);
  const shown = column ?? 0;
  const isLate = shown > SHOWN_COLUMNS / 2;

  return (
    <svg
      viewBox="0 0 720 290"
      role="img"
      aria-label="The launch fee falls from 20% to 1% in 3 minutes, fast at first and then slower"
      className="block w-full bg-panel tabular-nums"
      onPointerLeave={() => setColumn(null)}
      onPointerMove={(event) => {
        const box = event.currentTarget.getBoundingClientRect();
        const x = ((event.clientX - box.left) / box.width) * 720;
        const place = Math.floor(((x - PLOT.left) / (PLOT.right - PLOT.left)) * SHOWN_COLUMNS);
        setColumn(Math.min(SHOWN_COLUMNS - 1, Math.max(0, place)));
      }}
    >
      {LEVELS.map((level) => (
        <g key={level}>
          <path d={`M${PLOT.left} ${yOf(level)}H${PLOT.right}`} className="stroke-line" />
          <text x={PLOT.left - 10} y={yOf(level) + 5} textAnchor="end" className="fill-muted text-sm">
            {level * 100}%
          </text>
        </g>
      ))}
      {MINUTES.map((seconds) => (
        <text
          key={seconds}
          x={xOf(seconds / COLUMN_SECONDS)}
          y={PLOT.bottom + 26}
          textAnchor="middle"
          className="fill-muted text-sm"
        >
          {formatClock(seconds)}
        </text>
      ))}
      <path d={`M${steps.join("L")}`} fill="none" strokeWidth="3" strokeLinejoin="round" className="stroke-red" />
      {column === null ? (
        <>
          <text x={xOf(3)} y={yOf(0.172)} className="fill-ink text-base font-semibold">
            20% at launch
          </text>
          <text x={PLOT.right} y={yOf(0.02)} textAnchor="end" className="fill-ink text-base font-semibold">
            1% from 3:00
          </text>
        </>
      ) : (
        <g>
          <path d={`M${xOf(shown + 0.5)} ${PLOT.top}V${PLOT.bottom}`} className="stroke-muted" />
          <circle cx={xOf(shown + 0.5)} cy={yOf(feeAt(shown))} r="6" strokeWidth="2" className="fill-red stroke-panel" />
          <text
            x={xOf(shown + 0.5) + (isLate ? -14 : 14)}
            y={PLOT.top + 14}
            textAnchor={isLate ? "end" : "start"}
            strokeWidth="5"
            paintOrder="stroke"
            className="fill-ink stroke-panel text-base font-semibold"
          >
            {percentOf(feeAt(shown))} at {formatClock(shown * COLUMN_SECONDS)}
          </text>
        </g>
      )}
    </svg>
  );
}
