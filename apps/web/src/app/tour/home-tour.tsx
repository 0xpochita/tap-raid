"use client";

import { AnimatePresence } from "motion/react";
import dynamic from "next/dynamic";
import { useNetwork } from "../network";
import { homeTourOn } from "./steps";
import { useTour } from "./use-tour";

const Tour = dynamic(() => import("./tour").then((module) => module.Tour));

export function HomeTour() {
  const network = useNetwork();
  const tour = useTour("home");
  return (
    <>
      <button
        onClick={tour.open}
        className="rounded-full bg-[url(/candy-stripe.svg)] p-[3px] text-lg font-semibold text-ink"
      >
        <span className="block rounded-full bg-panel px-6 py-2.5 hover:text-red">Show me around</span>
      </button>
      <AnimatePresence>
        {tour.isOpen && <Tour key="tour" steps={homeTourOn(network)} onClose={tour.close} />}
      </AnimatePresence>
    </>
  );
}
