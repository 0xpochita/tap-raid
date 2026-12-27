"use client";

import { AnimatePresence } from "motion/react";
import { useState } from "react";
import { shortenAddress } from "@/application/raid-board";
import { LoginDialog } from "./login-dialog";
import { useAccount } from "./use-account";

export function LoginButton() {
  const { account } = useAccount();
  const [isOpen, setIsOpen] = useState(false);
  return (
    <>
      <button
        data-tour="login"
        onClick={() => setIsOpen(true)}
        className={`h-11 shrink-0 rounded-full px-3 text-sm font-semibold whitespace-nowrap sm:px-5 ${
          account ? "border border-line hover:border-red" : "bg-red text-panel"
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
