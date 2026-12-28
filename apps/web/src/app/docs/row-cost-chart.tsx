import { formatAmount } from "@/application/format-money";
import { isArmoured, miniCurve } from "@/domain/curve";

const { rowCosts } = miniCurve;
const most = Math.max(...rowCosts);

export function RowCostChart() {
  return (
    <div className="bg-panel p-4 sm:p-5">
      <p className="mb-3 flex flex-wrap gap-x-5 gap-y-1 text-sm">
        <span className="flex items-center gap-2">
          <span aria-hidden className="size-3 rounded-sm bg-muted/50" />
          Normal row
        </span>
        <span className="flex items-center gap-2">
          <span aria-hidden className="size-3 rounded-sm bg-red" />
          Ice armour
        </span>
      </p>
      <ol className="flex h-52 items-end gap-0.5 sm:gap-1">
        {rowCosts.map((cost, row) => (
          <li
            key={row}
            title={`Row ${row + 1}: ${formatAmount(cost, "SOL")} SOL`}
            className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1 text-xs hover:font-semibold"
          >
            {isArmoured(row) && (
              <span className="whitespace-nowrap max-sm:text-[10px]">{cost.toFixed(3)}</span>
            )}
            <span
              className={`w-full rounded-t-sm ${isArmoured(row) ? "bg-red" : "bg-muted/50"}`}
              style={{ height: `${(cost / most) * 75}%` }}
            />
            <span className="text-muted max-sm:text-[10px]">{row + 1}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
