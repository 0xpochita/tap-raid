import type { ReactNode } from "react";
import type { Coin } from "@/domain/coin";
import { ROWS } from "@/domain/curve";

export function Stat({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="font-semibold">{children}</dd>
    </div>
  );
}

type BossHealthProps = Pick<Coin, "health"> & Partial<Pick<Coin, "row">>;

export function BossHealth({ health, row }: BossHealthProps) {
  const percent = Math.ceil(health * 100);
  return (
    <div>
      <div className="mb-1.5 flex justify-between text-xs">
        <span>{percent === 0 ? "Krampus is down" : `Krampus ${percent}% HP`}</span>
        {row && <span className="text-muted">Row {row}/{ROWS}</span>}
      </div>
      <div
        role="progressbar"
        aria-label="Boss health"
        aria-valuenow={percent}
        className="h-2.5 overflow-hidden rounded-full bg-line"
      >
        <div className="h-full rounded-full bg-[url(/candy-stripe.svg)]" style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}
