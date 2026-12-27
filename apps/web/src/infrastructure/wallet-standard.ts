import { isObject } from "./browser-store";

const REGISTER = "wallet-standard:register-wallet";
const READY = "wallet-standard:app-ready";
const CONNECT = "standard:connect";
const DISCONNECT = "standard:disconnect";
const SIGN = "solana:signTransaction";
const CHAIN = "solana:devnet";

type StandardAccount = { address: string; chains: readonly string[] };

type StandardWallet = {
  name: string;
  icon: string;
  accounts: readonly StandardAccount[];
  features: {
    [CONNECT]: {
      connect(input?: { silent?: boolean }): Promise<{ accounts: readonly StandardAccount[] }>;
    };
    [DISCONNECT]?: { disconnect(): Promise<void> };
    [SIGN]: {
      signTransaction(input: {
        account: StandardAccount;
        transaction: Uint8Array;
        chain: string;
      }): Promise<readonly { signedTransaction: Uint8Array }[]>;
    };
  };
};

const isSolanaWallet = (wallet: unknown): wallet is StandardWallet =>
  isObject(wallet) &&
  typeof wallet.name === "string" &&
  typeof wallet.icon === "string" &&
  isObject(wallet.features) &&
  CONNECT in wallet.features &&
  SIGN in wallet.features;

export const iconOf = ({ icon }: StandardWallet) => (icon.startsWith("data:image/") ? icon : null);

export function watchWallets(onChange: (wallets: StandardWallet[]) => void) {
  const wallets = new Map<string, StandardWallet>();
  const register = (...found: unknown[]) => {
    for (const wallet of found) if (isSolanaWallet(wallet)) wallets.set(wallet.name, wallet);
    onChange([...wallets.values()]);
    return () => {};
  };
  const api = { register };
  const accept = (event: Event) => {
    if (event instanceof CustomEvent && typeof event.detail === "function") event.detail(api);
  };
  window.addEventListener(REGISTER, accept);
  window.dispatchEvent(new CustomEvent(READY, { detail: api }));
  return () => window.removeEventListener(REGISTER, accept);
}

export async function connectWallet(wallet: StandardWallet, silent: boolean) {
  const { accounts } = await wallet.features[CONNECT].connect(silent ? { silent } : undefined);
  return accounts.at(0) ?? wallet.accounts.at(0) ?? null;
}

export const disconnectWallet = async (wallet: StandardWallet) =>
  wallet.features[DISCONNECT]?.disconnect();

export async function signWith(
  wallet: StandardWallet,
  account: StandardAccount,
  transaction: Uint8Array,
) {
  const [signed] = await wallet.features[SIGN].signTransaction({
    account,
    transaction,
    chain: CHAIN,
  });
  return signed.signedTransaction;
}

export type { StandardAccount, StandardWallet };
