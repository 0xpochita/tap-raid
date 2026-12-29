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
