"use client";

import { AnimatePresence } from "motion/react";
import { useState } from "react";
import { shortenAddress } from "@/application/raid-board";
import { LoginDialog } from "./lazy-login-dialog";
import { useAccount } from "./use-account";

export function LoginButton() {
  const { account } = useAccount();
  const [isOpen, setIsOpen] = useState(false);
  return (
    <>
      <button
        data-tour="login"
        onClick={() => setIsOpen(true)}
        className={`rounded-r-full pr-4 pl-3 text-sm font-semibold whitespace-nowrap ${
          account
            ? "border-l border-line hover:bg-snow hover:text-red"
            : "bg-ink text-panel hover:bg-red-deep"
        }`}
      >
        {account ? shortenAddress(account.address) : "Login"}
      </button>
      <AnimatePresence>
        {isOpen && <LoginDialog key="login" onClose={() => setIsOpen(false)} />}
      </AnimatePresence>
    </>
  );
}
