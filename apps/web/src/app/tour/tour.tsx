import { AnimatePresence } from "motion/react";
import * as m from "motion/react-m";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { fade, popUp } from "../motion";
import { SnowCap } from "../snow/snow-cap";
import type { TourStep } from "./steps";

const MARGIN = 8;
const GAP = 14;
const EDGE = 12;
const CARD_WIDTH = 344;
const GLIDE = { type: "spring", duration: 0.45, bounce: 0.12 } as const;

type Box = { x: number; y: number; width: number; height: number };

const visible = (name: string) =>
  [...document.querySelectorAll(`[data-tour="${name}"]`)].find(
    (element) => element.getBoundingClientRect().width > 0,
  );

const targetOf = ({ target, fallback }: TourStep) =>
  visible(target) ?? (fallback ? visible(fallback) : undefined);

function boxOf(step: TourStep): Box | null {
  const target = targetOf(step);
  if (!target) return null;
  const { left, top, width, height } = target.getBoundingClientRect();
  const y = Math.max(EDGE, top - MARGIN);
  const bottom = Math.min(window.innerHeight - EDGE, top + height + MARGIN);
  return { x: left - MARGIN, y, width: width + MARGIN * 2, height: Math.max(0, bottom - y) };
}

const isSame = (a: Box | null, b: Box | null) =>
  a?.x === b?.x && a?.y === b?.y && a?.width === b?.width && a?.height === b?.height;

function placeCard(box: Box | null, cardHeight: number) {
  const { innerWidth, innerHeight } = window;
  const width = Math.min(CARD_WIDTH, innerWidth - EDGE * 2);
  if (!box) return { width, left: (innerWidth - width) / 2, top: (innerHeight - cardHeight) / 2 };
  const centred = box.x + box.width / 2 - width / 2;
  const left = Math.min(innerWidth - width - EDGE, Math.max(EDGE, centred));
  const below = box.y + box.height + GAP;
  const above = box.y - GAP - cardHeight;
  const lowest = innerHeight - cardHeight - EDGE;
  if (below <= lowest) return { width, left, top: below };
  return { width, left, top: above >= EDGE ? above : lowest };
}

type TourProps = { steps: TourStep[]; onClose: () => void };

export function Tour({ steps, onClose }: TourProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const [box, setBox] = useState<Box | null>(null);
  const [cardHeight, setCardHeight] = useState(0);
  const step = steps[index];
  const isLast = index === steps.length - 1;

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  useEffect(() => {
    targetOf(step)?.scrollIntoView({ block: "center", behavior: "instant" });
    let frame = requestAnimationFrame(function follow() {
      const next = boxOf(step);
      setBox((current) => (isSame(current, next) ? current : next));
      setCardHeight(cardRef.current?.offsetHeight ?? 0);
      frame = requestAnimationFrame(follow);
    });
    return () => cancelAnimationFrame(frame);
  }, [step]);

  const next = () => (isLast ? onClose() : setIndex(index + 1));
  const back = () => setIndex(Math.max(0, index - 1));

  return (
    <dialog
      ref={dialogRef}
      aria-label="Guide"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onKeyDown={(event) => {
        if (event.key === "ArrowRight") next();
        if (event.key === "ArrowLeft") back();
      }}
      className="fixed inset-0 m-0 size-full max-h-none max-w-none overflow-hidden bg-transparent p-0 text-ink backdrop:bg-transparent"
    >
      <m.div {...fade} className="absolute inset-0">
        {box ? (
          <m.div
            aria-hidden
            initial={false}
            animate={box}
            transition={GLIDE}
            className="absolute top-0 left-0 rounded-3xl border-2 border-panel shadow-[0_0_0_200vmax_rgb(16_33_47/0.6)]"
          />
        ) : (
          <div aria-hidden className="absolute inset-0 bg-ink/60" />
        )}
      </m.div>
      {cardHeight === 0 && <div ref={cardRef} className="invisible absolute h-52 w-80" />}
      <AnimatePresence mode="wait">
        {cardHeight > 0 && (
          <m.div
            key={index}
            ref={cardRef}
            {...popUp}
            style={placeCard(box, cardHeight)}
            className="absolute rounded-3xl border border-line bg-panel p-5 pt-8"
          >
            <SnowCap />
            <div className="flex items-start gap-3">
              <Image src="/mascots/santa.webp" alt="" width={52} height={52} unoptimized />
              <div aria-live="polite">
                <h2 className="text-xl leading-tight font-normal tracking-tight">{step.title}</h2>
                <p className="mt-1.5 text-sm text-pretty text-muted">{step.text}</p>
              </div>
            </div>
            <div className="mt-5 flex items-center gap-2">
              <span className="mr-auto flex gap-1.5" aria-label={`Step ${index + 1} of ${steps.length}`}>
                {steps.map(({ title }, dot) => (
                  <span
                    key={title}
                    className={`h-2 rounded-full transition-[width] ${
                      dot === index ? "w-5 bg-red" : "w-2 bg-line"
                    }`}
                  />
                ))}
              </span>
              <button
                onClick={index === 0 ? onClose : back}
                className="h-11 rounded-full px-4 text-sm font-semibold text-muted hover:text-ink"
              >
                {index === 0 ? "Skip" : "Back"}
              </button>
              <button
                onClick={next}
                autoFocus
                className="h-11 rounded-full bg-red px-5 text-sm font-semibold text-panel"
              >
                {isLast ? "Let's go" : "Next"}
              </button>
            </div>
          </m.div>
        )}
      </AnimatePresence>
    </dialog>
  );
}
