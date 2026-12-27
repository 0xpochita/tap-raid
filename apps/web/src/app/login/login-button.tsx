"use client";

import { AnimatePresence } from "motion/react";
import { useState } from "react";
import { shortenAddress } from "@/application/live-raid";
import { LoginDialog } from "./login-dialog";
import { useAccount } from "./use-account";

export function LoginButton() {
  const { account } = useAccount();
  const [isOpen, setIsOpen] = useState(false);
  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className={`h-11 shrink-0 rounded-full px-4 text-sm font-semibold whitespace-nowrap sm:px-5 ${
          account ? "border border-line hover:border-red" : "bg-red text-panel hover:bg-red/85"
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
