"use client";

import { AnimatePresence, MotionConfig, motion } from "motion/react";
import type { ReactNode } from "react";

const SPRING = { type: "spring", duration: 0.35, bounce: 0.18 } as const;
const LEAVE = { duration: 0.16, ease: "easeIn" } as const;

export const popUp = {
  initial: { opacity: 0, y: 24, scale: 0.96 },
  animate: { opacity: 1, y: 0, scale: 1, transition: SPRING },
  exit: { opacity: 0, y: 14, scale: 0.97, transition: LEAVE },
};

export const fade = {
  initial: { opacity: 0 },
  animate: { opacity: 1, transition: { duration: 0.2 } },
  exit: { opacity: 0, transition: LEAVE },
};

export const MotionSettings = ({ children }: { children: ReactNode }) => (
  <MotionConfig reducedMotion="user">{children}</MotionConfig>
);

type PopUpProps = { isShown: boolean; id?: string; children: ReactNode };

export const PopUp = ({ isShown, id = "pop-up", children }: PopUpProps) => (
  <AnimatePresence mode="popLayout" initial={false}>
    {isShown && (
      <motion.div key={id} {...popUp}>
        {children}
      </motion.div>
    )}
  </AnimatePresence>
);
