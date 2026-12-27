import { useEffect, useRef } from "react";
import type { ComponentProps } from "react";
import { PLAY_TOKEN } from "@/domain/play-token";
import { BuyRaid } from "./buy-raid";

type BuyDialogProps = ComponentProps<typeof BuyRaid> & { onClose: () => void };

export function BuyDialog({ onClose, ...purchase }: BuyDialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) event.currentTarget.close();
      }}
      aria-label={`Get ${PLAY_TOKEN}`}
      className="m-auto w-[min(26rem,calc(100vw-1rem))] rounded-3xl border border-line bg-panel p-0 text-ink backdrop:bg-ink/40 max-sm:mb-2"
    >
      <div className="p-5">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-2xl font-normal tracking-tight">Get {PLAY_TOKEN}</h2>
          <button
            onClick={() => ref.current?.close()}
            aria-label="Close"
            className="-mr-2 grid size-11 place-items-center rounded-full hover:bg-snow"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden className="size-5">
              <path d="m6 6 12 12M18 6 6 18" />
            </svg>
          </button>
        </div>
        <BuyRaid {...purchase} />
      </div>
    </dialog>
  );
}
