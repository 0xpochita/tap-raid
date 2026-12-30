import { LoginError, loggedOut } from "@/application/account";
import type { Account, AccountGateway, AccountState } from "@/application/account";
import { encodeBase58 } from "./base58";
import { createBrowserStore } from "./browser-store";
import { signBytes, walletAddress } from "./browser-wallet";
import { fromBase64, toBase64 } from "./bytes";
import { messageOf, readSignature } from "./unsigned-transaction";
import {
  canSend,
  connectWallet,
  disconnectWallet,
  iconOf,
  sendWith,
  signWith,
  watchWallets,
} from "./wallet-standard";
import type { StandardAccount, StandardWallet } from "./wallet-standard";

const QUICK = "Quick play";

const lastLogin = createBrowserStore<string | null>("tap-raid-login", null, (saved) =>
  typeof saved === "string" ? saved : null,
);

const acceptedRisk = createBrowserStore("tap-raid-knows-risk", false, (saved) => saved === true);

const listeners = new Set<() => void>();
let state: AccountState = loggedOut;
let wallets: StandardWallet[] = [];
let connected: { wallet: StandardWallet; account: StandardAccount } | null = null;

function change(next: Partial<AccountState>) {
  state = { ...state, ...next };
  for (const listener of listeners) listener();
}

function enter(account: Account) {
  lastLogin.write(account.kind === "quick" ? QUICK : account.name);
  change({ account });
}

async function loginQuick() {
  connected = null;
  enter({ kind: "quick", name: QUICK, icon: null, address: await walletAddress() });
}

async function connect(wallet: StandardWallet, silent: boolean) {
  const account = await connectWallet(wallet, silent);
  if (!account) {
    if (silent) return;
    throw new LoginError(`${wallet.name} did not share an account`);
  }
  connected = { wallet, account };
  enter({ kind: "wallet", name: wallet.name, icon: iconOf(wallet), address: account.address });
}

function resume() {
  if (state.account) return;
  const last = lastLogin.read();
  const wallet = wallets.find(({ name }) => name === last);
  const login = last === QUICK ? loginQuick() : wallet && connect(wallet, true);
  login?.catch((error: unknown) => console.warn("The last login did not resume", error));
}

export const accounts: AccountGateway = {
  subscribe: (listener) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
  read: () => state,
  start: () => {
    change({ knowsRisk: acceptedRisk.read() });
    const stop = watchWallets((found) => {
      wallets = found;
      change({
        options: found.map((wallet) => ({
          name: wallet.name,
          icon: iconOf(wallet),
          canSend: canSend(wallet),
        })),
      });
      resume();
    });
    resume();
    return stop;
  },
  loginQuick,
  loginWith: async (name) => {
    const wallet = wallets.find((option) => option.name === name);
    if (!wallet) throw new LoginError(`${name} is not in this browser`);
    await connect(wallet, false);
  },
  acceptRisk: () => {
    acceptedRisk.write(true);
    change({ knowsRisk: true });
  },
  logout: async () => {
    const wallet = connected?.wallet;
    connected = null;
    lastLogin.write(null);
    change({ account: null });
    if (wallet) await disconnectWallet(wallet);
  },
  sign: async (transaction) => {
    const bytes = fromBase64(transaction);
    if (!connected) return signBytes(messageOf(bytes).slice());
    const { wallet, account } = connected;
    const signed = await signWith(wallet, account, bytes);
    const signature = readSignature(signed, bytes);
    if (!signature) throw new LoginError(`${wallet.name} changed the transaction`);
    return toBase64(signature);
  },  signAndSend: async (transaction) => {
    if (!connected) throw new LoginError("Connect your own wallet first");
    const { wallet, account } = connected;
    const signature = await sendWith(wallet, account, fromBase64(transaction));
    if (!signature) throw new LoginError(`${wallet.name} cannot send transactions`);
    return encodeBase58(signature);
  },
};
