export type Account = {
  kind: "quick" | "wallet";
  name: string;
  icon: string | null;
  address: string;
};

export type WalletOption = { name: string; icon: string | null };

export type AccountState = { account: Account | null; options: WalletOption[] };

export type AccountGateway = {
  subscribe(listener: () => void): () => void;
  read(): AccountState;
  start(): () => void;
  loginQuick(): Promise<void>;
  loginWith(wallet: string): Promise<void>;
  logout(): Promise<void>;
  sign(transaction: string): Promise<string>;
};

export class LoginError extends Error {}

export const loggedOut: AccountState = { account: null, options: [] };
