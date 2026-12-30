import type { NetworkName } from "../domain/network.ts";

export type Account = {
  kind: "quick" | "wallet";
  name: string;
  icon: string | null;
  address: string;
};

export type WalletOption = { name: string; icon: string | null; canSend: boolean };

export type AccountState = {
  account: Account | null;
  options: WalletOption[];
  knowsRisk: boolean;
};

export type AccountGateway = {
  subscribe(listener: () => void): () => void;
  read(): AccountState;
  start(): () => void;
  loginQuick(): Promise<void>;
  loginWith(wallet: string): Promise<void>;
  acceptRisk(): void;
  logout(): Promise<void>;
  sign(transaction: string): Promise<string>;
  signAndSend(transaction: string): Promise<string>;
};

export class LoginError extends Error {}

export const loggedOut: AccountState = { account: null, options: [], knowsRisk: false };

export function accountOn({ account, knowsRisk }: AccountState, network: NetworkName) {
  if (network === "devnet") return account;
  return account?.kind === "wallet" && knowsRisk ? account : null;
}
