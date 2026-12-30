import { useSyncExternalStore } from "react";
import { accountOn, loggedOut } from "@/application/account";
import { accounts } from "@/infrastructure/browser-accounts";
import { useNetwork } from "../network";

export function useAccount() {
  const network = useNetwork();
  const state = useSyncExternalStore(accounts.subscribe, accounts.read, () => loggedOut);
  return { account: accountOn(state, network), options: state.options };
}
