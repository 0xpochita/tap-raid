import Image from "next/image";
import { useEffect, useState } from "react";
import { ExchangeError } from "@/application/exchange";
import type { RaidExchange } from "@/application/exchange";
import { formatAmount, formatRaid } from "@/application/format-raid";
import { PLAY_TOKEN } from "@/domain/play-token";
import type { Currency } from "@/domain/purse";
import { SnowCap } from "../snow/snow-cap";

const presets: Record<Currency, number[]> = {
  USDC: [5, 10, 25, 50],
  SOL: [0.01, 0.05, 0.1, 0.25],
};
const WRITTEN_AMOUNT = /^\d+([.,]\d{1,6})?$/;
const QUOTE_DELAY = 200;

const formatBalance = (amount: number) =>
  amount.toLocaleString("en-US", { maximumFractionDigits: 4 });

const readAmount = (text: string) =>
  WRITTEN_AMOUNT.test(text.trim()) ? Number(text.trim().replace(",", ".")) : 0;

export const RaidMark = ({ size }: { size: number }) => (
  <Image src="/raid-token.svg" alt="" width={size} height={size} unoptimized className="shrink-0" />
);

type BuyRaidProps = {
  exchange: RaidExchange;
  balances: Partial<Record<Currency, number>>;
  onAddFunds: () => void;
  isAddingFunds?: boolean;
  onBought?: () => void;
};

export function BuyRaid({
  exchange, balances, onAddFunds, isAddingFunds = false, onBought,
}: BuyRaidProps) {
  const [currency, setCurrency] = useState<Currency>(exchange.accepts[0]);
  const [text, setText] = useState(String(presets[exchange.accepts[0]][1]));
  const [quote, setQuote] = useState<{ key: string; received: number } | null>(null);
  const [isBuying, setIsBuying] = useState(false);
  const [message, setMessage] = useState<{ text: string; receipt: string | null } | null>(null);
  const paid = readAmount(text);
  const balance = balances[currency] ?? 0;
  const key = `${currency}:${paid}`;
  const received = quote?.key === key ? quote.received : null;
  const isShort = paid > balance;

  useEffect(() => {
    if (paid <= 0) return;
    let isCurrent = true;
    const timer = setTimeout(() => {
      exchange.quote(currency, paid).then(
        (amount) => {
          if (isCurrent) setQuote({ key, received: amount });
        },
        () => {
          if (isCurrent) setMessage({ text: "No price right now. Try again.", receipt: null });
        },
      );
    }, QUOTE_DELAY);
    return () => {
      isCurrent = false;
      clearTimeout(timer);
    };
  }, [exchange, currency, paid, key]);

  const buy = async () => {
    setIsBuying(true);
    setMessage(null);
    try {
      const purchase = await exchange.buy(currency, paid);
      setMessage({
        text: `You got ${formatRaid(purchase.received)}`,
        receipt: purchase.receipt,
      });
      onBought?.();
    } catch (error) {
      const isKnown = error instanceof ExchangeError;
      setMessage({
        text: isKnown ? error.message : "The purchase did not go through. Nothing was spent.",
        receipt: null,
      });
    } finally {
      setIsBuying(false);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <RaidMark size={48} />
        <p className="text-sm text-pretty text-muted">
          {PLAY_TOKEN} is the token you play with. Every tap spends it to buy the coin and hit
          Krampus.
        </p>
      </div>

      <div role="group" aria-label="Pay with" className="flex gap-2">
        {exchange.accepts.map((option) => (
          <button
            key={option}
            onClick={() => {
              setCurrency(option);
              setText(String(presets[option][1]));
            }}
            aria-pressed={option === currency}
            className="flex flex-1 items-center gap-2.5 rounded-2xl border border-line p-2.5 text-left hover:border-red aria-pressed:border-red"
          >
            <Image
              src={`/tokens/${option.toLowerCase()}.webp`}
              alt=""
              width={32}
              height={32}
              unoptimized
              className="rounded-full"
            />
            <span className="text-sm">
              <span className="block font-semibold">{option}</span>
              <span className="block text-muted">{formatBalance(balances[option] ?? 0)}</span>
            </span>
          </button>
        ))}
      </div>

      <div>
        <label className="flex h-13 items-center rounded-2xl border border-line bg-snow px-4 focus-within:border-red">
          <span className="text-sm text-muted">Pay</span>
          <input
            value={text}
            onChange={(event) => {
              setText(event.target.value);
              setMessage(null);
            }}
            inputMode="decimal"
            autoComplete="off"
            aria-label={`Amount of ${currency} to pay`}
            className="w-full min-w-0 bg-transparent px-2 text-right text-lg font-semibold outline-none"
          />
          <span className="font-semibold">{currency}</span>
        </label>
        <div className="mt-2 grid grid-cols-4 gap-2">
          {presets[currency].map((option) => (
            <button
              key={option}
              onClick={() => setText(String(option))}
              aria-pressed={option === paid}
              className="h-10 rounded-full border border-line text-sm font-semibold hover:border-red aria-pressed:border-red aria-pressed:text-red"
            >
              {option}
            </button>
          ))}
        </div>
      </div>

      <p className="flex items-center justify-between">
        <span className="text-sm text-muted">You get about</span>
        <span className="flex items-center gap-1.5 text-2xl tracking-tight">
          {received === null ? "..." : formatAmount(received)}
          <RaidMark size={26} />
          {PLAY_TOKEN}
        </span>
      </p>

      {isShort ? (
        <button
          onClick={onAddFunds}
          disabled={isAddingFunds}
          className="h-13 rounded-full bg-[url(/candy-stripe.svg)] p-[3px] font-semibold"
        >
          <span className="flex h-full items-center justify-center rounded-full bg-panel hover:text-red">
            {isAddingFunds ? "Getting test funds..." : "Get free test funds"}
          </span>
        </button>
      ) : (
        <button
          onClick={buy}
          disabled={isBuying || received === null}
          className="relative h-13 rounded-full bg-red font-semibold text-panel enabled:hover:bg-red/85 disabled:bg-muted"
        >
          <SnowCap size="wide" />
          {isBuying ? "Buying..." : `Buy ${PLAY_TOKEN}`}
        </button>
      )}

      <p role="status" className="text-center text-sm">
        {message ? (
          <>
            <span className="font-semibold">{message.text}</span>{" "}
            {message.receipt && (
              <a href={message.receipt} target="_blank" rel="noreferrer" className="text-red underline">
                View transaction
              </a>
            )}
          </>
        ) : (
          <span className="text-muted">
            {exchange.isDemo
              ? "Demo price that never moves. No real money."
              : "Test money on Solana devnet. It has no value."}
          </span>
        )}
      </p>
    </div>
  );
}
