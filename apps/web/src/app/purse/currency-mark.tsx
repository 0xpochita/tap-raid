import Image from "next/image";
import type { Currency } from "@/domain/money";

type CurrencyMarkProps = { currency: Currency; size: number };

export const CurrencyMark = ({ currency, size }: CurrencyMarkProps) => (
  <Image
    src={`/tokens/${currency.toLowerCase()}.webp`}
    alt={currency}
    width={size}
    height={size}
    unoptimized
    className="shrink-0 rounded-full"
    style={{ width: size, height: size }}
  />
);
