"use client";

import { useEffect } from "react";
import { accounts } from "@/infrastructure/browser-accounts";

export function AccountWatcher() {
  useEffect(() => accounts.start(), []);
  return null;
}
