import Image from "next/image";
import { useEffect, useState } from "react";
import { LoginError } from "@/application/account";
import type { Account, WalletOption } from "@/application/account";
import { formatMoney } from "@/application/format-money";
import { accounts } from "@/infrastructure/browser-accounts";
import { liveRaids } from "@/infrastructure/http-live-raids";
import { Dialog } from "../dialog";
import { CurrencyMark } from "../purse/currency-mark";
import { Bone } from "../skeleton";
import { useAccount } from "./use-account";

const QuickPlayMark = ({ size }: { size: number }) => (
  <Image src="/mark.svg" alt="" width={size} height={size} unoptimized className="shrink-0" />
);

function WalletIcon({ icon, size }: { icon: string | null; size: number }) {
  if (!icon) {
    return <span className="shrink-0 rounded-lg bg-snow" style={{ width: size, height: size }} />;
  }
  return (
    <Image
      src={icon}
      alt=""
      width={size}
      height={size}
      unoptimized
      className="shrink-0 rounded-lg object-contain"
      style={{ width: size, height: size }}
    />
  );
}

type LoginChoicesProps = { options: WalletOption[]; onDone: () => void };

function LoginChoices({ options, onDone }: LoginChoicesProps) {
  const [isBusy, setIsBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const login = async (enter: () => Promise<void>) => {
    setIsBusy(true);
    setProblem(null);
    try {
      await enter();
      onDone();
    } catch (error) {
      setProblem(error instanceof LoginError ? error.message : "Login was cancelled");
      setIsBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-2.5">
      <button
        onClick={() => login(accounts.loginQuick)}
        disabled={isBusy}
        className="flex w-full items-center gap-3 rounded-2xl border border-line p-3 text-left enabled:hover:border-red disabled:opacity-60"
      >
        <QuickPlayMark size={40} />
        <span>
          <span className="block font-semibold">Quick play</span>
          <span className="block text-sm text-muted">
            No install and no popups. Lives in this browser, for test money only.
          </span>
        </span>
      </button>
      <h3 className="px-1 pt-2 font-semibold">Your own wallet</h3>
      {options.length > 0 ? (
        <>
          <p className="-mt-2 px-1 text-sm text-muted">It asks you to approve every tap.</p>
          <ul className="grid grid-cols-2 gap-2">
            {options.map(({ name, icon }) => (
              <li key={name}>
                <button
                  onClick={() => login(() => accounts.loginWith(name))}
                  disabled={isBusy}
                  className="flex w-full items-center gap-2.5 rounded-2xl border border-line p-2.5 text-left text-sm font-semibold enabled:hover:border-red disabled:opacity-60"
                >
                  <WalletIcon icon={icon} size={32} />
                  <span className="truncate">{name}</span>
                </button>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className="-mt-2 px-1 text-sm text-muted">
          No Solana wallet found in this browser. Add Phantom, Solflare or Backpack to use your own.
        </p>
      )}
      <p role="status" className="px-1 pt-1 text-sm text-muted">
        {problem ? (
          <span className="font-semibold text-red">{problem}</span>
        ) : (
          "Login only shows us your address. Everything here is on devnet, with test money."
        )}
      </p>
    </div>
  );
}

function LoggedIn({ account, onDone }: { account: Account; onDone: () => void }) {
  const [balance, setBalance] = useState<number | "unknown" | null>(null);
  const [isCopied, setIsCopied] = useState(false);

  useEffect(() => {
    let isCurrent = true;
    liveRaids.balance().then(
      (found) => {
        if (isCurrent) setBalance(found);
      },
      (error: unknown) => {
        console.warn("The devnet balance is not readable", error);
        if (isCurrent) setBalance("unknown");
      },
    );
    return () => {
      isCurrent = false;
    };
  }, [account.address]);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-3">
        {account.kind === "quick" ? <QuickPlayMark size={48} /> : <WalletIcon icon={account.icon} size={48} />}
        <div className="min-w-0">
          <p className="font-semibold">{account.name}</p>
          <p className="text-sm break-all text-muted">{account.address}</p>
        </div>
      </div>
      <p className="flex items-center justify-between rounded-2xl bg-snow px-4 py-3">
        <span className="text-sm text-muted">Devnet balance</span>
        <span className="flex items-center gap-2 font-semibold">
          <CurrencyMark currency="SOL" size={20} />
          {balance === null && <Bone className="h-4 w-20" />}
          {balance === "unknown" && "Not available"}
          {typeof balance === "number" && formatMoney(balance, "SOL")}
        </span>
      </p>
      <div className="flex gap-2">
        <button
          onClick={() =>
            navigator.clipboard.writeText(account.address).then(
              () => setIsCopied(true),
              (error: unknown) => console.warn("The address was not copied", error),
            )
          }
          className="h-12 flex-1 rounded-full border border-line font-semibold hover:border-red"
        >
          {isCopied ? "Copied" : "Copy address"}
        </button>
        <button
          onClick={() => {
            onDone();
            accounts
              .logout()
              .catch((error: unknown) => console.warn("The wallet stayed connected", error));
          }}
          className="h-12 flex-1 rounded-full border border-line font-semibold hover:border-red hover:text-red"
        >
          Log out
        </button>
      </div>
    </div>
  );
}

export function LoginDialog({ onClose }: { onClose: () => void }) {
  const { account: current, options } = useAccount();
  const [account] = useState(current);
  return (
    <Dialog title={account ? "Your wallet" : "Login"} onClose={onClose}>
      {account ? (
        <LoggedIn account={account} onDone={onClose} />
      ) : (
        <LoginChoices options={options} onDone={onClose} />
      )}
    </Dialog>
  );
}
