import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { formatAmount } from "@/application/format-raid";
import type { RaidControls } from "@/application/raid-session";
import { PLAY_TICKER } from "@/domain/play-token";
import { LARGEST_TAP, SMALLEST_TAP, readTapAmount, tapSizes } from "@/domain/raid";
import { popUp } from "../motion";
import { RaidMark } from "../purse/raid-mark";

type CustomAmountProps = { size: number; onChoose: (size: number) => void };

function CustomAmount({ size, onChoose }: CustomAmountProps) {
  const isCustom = !tapSizes.includes(size);
  const [text, setText] = useState(isCustom ? String(size) : "");
  const [hasProblem, setHasProblem] = useState(false);

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        const amount = readTapAmount(text);
        setHasProblem(amount === null);
        if (amount !== null) onChoose(amount);
      }}
      className="mt-1.5 border-t border-line pt-1.5"
    >
      <div
        className={`flex h-11 items-center rounded-xl border bg-snow pl-3 focus-within:border-red ${
          isCustom ? "border-red" : "border-line"
        }`}
      >
        <RaidMark size={24} />
        <input
          value={text}
          onChange={(event) => {
            setText(event.target.value);
            setHasProblem(false);
          }}
          inputMode="numeric"
          autoComplete="off"
          placeholder="Custom"
          aria-label="Custom amount per tap"
          aria-invalid={hasProblem}
          aria-describedby="custom-amount-range"
          className="w-full min-w-0 bg-transparent px-2.5 text-base font-semibold outline-none placeholder:font-normal placeholder:text-muted"
        />
        <button className="mr-1 h-9 shrink-0 rounded-lg bg-red px-3 text-sm font-semibold text-panel hover:bg-red/85">
          Set
        </button>
      </div>
      <p
        id="custom-amount-range"
        role={hasProblem ? "alert" : undefined}
        className={`px-3 pt-1.5 pb-1 text-xs ${hasProblem ? "font-semibold text-red" : "text-muted"}`}
      >
        {hasProblem ? "Use" : "From"} {SMALLEST_TAP} to {formatAmount(LARGEST_TAP)} {PLAY_TICKER}
      </p>
    </form>
  );
}

type TapSizePickerProps = { size: number; session: RaidControls };

export function TapSizePicker({ size, session }: TapSizePickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  const choose = (option: number) => {
    session.chooseSize(option);
    setIsOpen(false);
  };

  useEffect(() => {
    const chooseByKey = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.key === "Escape") setIsOpen(false);
      if (event.target instanceof HTMLInputElement) return;
      const picked = tapSizes.find((_, index) => event.key === String(index + 1));
      if (picked) session.chooseSize(picked);
    };
    const closeOutside = (event: PointerEvent) => {
      if (event.target instanceof Node && !ref.current?.contains(event.target)) {
        setIsOpen(false);
      }
    };
    window.addEventListener("keydown", chooseByKey);
    window.addEventListener("pointerdown", closeOutside);
    return () => {
      window.removeEventListener("keydown", chooseByKey);
      window.removeEventListener("pointerdown", closeOutside);
    };
  }, [session]);

  return (
    <div ref={ref} className="pointer-events-auto relative">
      <AnimatePresence>
        {isOpen && (
          <motion.div
            {...popUp}
            role="group"
            aria-label="Amount per tap"
            className="absolute bottom-full left-0 mb-3 origin-bottom-left w-56 rounded-2xl border border-line bg-panel p-1.5"
          >
            <p className="px-3 pt-1.5 pb-1 text-xs text-muted">{PLAY_TICKER} per tap</p>
            {tapSizes.map((option, index) => (
              <button
                key={option}
                onClick={() => choose(option)}
                aria-pressed={option === size}
                className="group flex h-11 w-full items-center justify-between rounded-xl px-3 font-semibold hover:bg-snow aria-pressed:bg-red aria-pressed:text-panel"
              >
                <span className="flex items-center gap-2.5">
                  <RaidMark size={24} isOnRed={option === size} />
                  {formatAmount(option)}
                </span>
                <kbd className="grid size-6 place-items-center rounded-md border border-line font-sans text-xs text-muted group-aria-pressed:border-panel group-aria-pressed:text-panel max-md:hidden">
                  {index + 1}
                </kbd>
              </button>
            ))}
            <CustomAmount size={size} onChoose={choose} />
          </motion.div>
        )}
      </AnimatePresence>
      <button
        onClick={() => setIsOpen(!isOpen)}
        aria-label={`Amount per tap, ${formatAmount(size)}`}
        aria-expanded={isOpen}
        className="flex h-13 min-w-20 items-center justify-center gap-2 rounded-full border border-line bg-panel px-4 font-semibold hover:border-red aria-expanded:border-red"
      >
        <RaidMark size={24} />
        {formatAmount(size)}
      </button>
    </div>
  );
}
