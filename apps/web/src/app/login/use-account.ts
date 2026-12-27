import { useSyncExternalStore } from "react";
import { loggedOut } from "@/application/account";
import { accounts } from "@/infrastructure/browser-accounts";

export const useAccount = () =>
  useSyncExternalStore(accounts.subscribe, accounts.read, () => loggedOut);
