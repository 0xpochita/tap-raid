import { currencies } from "@/domain/money";
import type { Currency } from "@/domain/money";
import { CurrencyMark } from "./currency-mark";

type PayWithProps = { current: Currency; onChange: (currency: Currency) => void };

export const PayWith = ({ current, onChange }: PayWithProps) => (
  <div role="group" aria-label="Pay with" className="grid grid-cols-2 gap-1 rounded-full bg-snow p-1">
    {currencies.map((currency) => (
      <button
        key={currency}
        onClick={() => onChange(currency)}
        aria-pressed={currency === current}
        className="flex h-9 items-center justify-center gap-1.5 rounded-full text-sm font-semibold text-muted hover:text-ink aria-pressed:bg-panel aria-pressed:text-ink"
      >
        <CurrencyMark currency={currency} size={20} />
        {currency}
      </button>
    ))}
  </div>
);
