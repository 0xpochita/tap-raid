"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

const MILLISECONDS = 1_000;

export function RefreshEvery({ seconds }: { seconds: number }) {
  const router = useRouter();
  useEffect(() => {
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, seconds * MILLISECONDS);
    return () => clearInterval(timer);
  }, [router, seconds]);
  return null;
}

const note = "rounded-2xl border border-line bg-panel p-6 text-muted";

export const DevnetDown = () => (
  <p className={note}>Devnet is not answering right now. This page tries again on its own.</p>
);

export const DevnetLoading = () => <p className={note}>Reading raids from Solana devnet...</p>;
