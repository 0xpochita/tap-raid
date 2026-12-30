import Image from "next/image";
import { useEffect, useState } from "react";
import { LoginError } from "@/application/account";
import type { Account, WalletOption } from "@/application/account";
import { formatMoney } from "@/application/format-money";
import { networkLabels } from "@/domain/network";
import { accounts } from "@/infrastructure/browser-accounts";
import { Dialog } from "../dialog";
import { useNetwork, useRaids } from "../network";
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

type WalletListProps = {
  options: WalletOption[];
  isDisabled: boolean;
  onPick: (name: string) => void;
};

function WalletList({ options, isDisabled, onPick }: WalletListProps) {
  if (options.length === 0) {
    return (
      <p className="-mt-2 px-1 text-sm text-muted">
        No Solana wallet found in this browser. Add Phantom, Solflare or Backpack to use your own.
      </p>
    );
  }
  return (
    <>
      <p className="-mt-2 px-1 text-sm text-muted">It asks you to approve every tap.</p>
      <ul className="grid grid-cols-2 gap-2">
        {options.map(({ name, icon }) => (
          <li key={name}>
            <button
              onClick={() => onPick(name)}
              disabled={isDisabled}
              className="flex w-full items-center gap-2.5 rounded-2xl border border-line p-2.5 text-left text-sm font-semibold enabled:hover:border-red disabled:opacity-60"
            >
              <WalletIcon icon={icon} size={32} />
              <span className="truncate">{name}</span>
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}

function RiskCheck({ isChecked, onChange }: { isChecked: boolean; onChange: (is: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-line p-4 hover:border-red">
      <input
        type="checkbox"
        checked={isChecked}
        onChange={(event) => onChange(event.target.checked)}
        className="mt-0.5 size-5 shrink-0 accent-red"
      />
      <span className="text-sm">
        <span className="block font-semibold">I know this is real money</span>
        <span className="block text-pretty text-muted">
          Every tap spends real SOL, and I can lose all of it. The launch fee starts at 20%, the
          game is not audited, and nothing here is financial advice. I am an adult and may use this
          where I live.
        </span>
      </span>
    </label>
  );
}

type LoginChoicesProps = { options: WalletOption[]; onDone: () => void };

function LoginChoices({ options, onDone }: LoginChoicesProps) {
  const isDemo = useNetwork() === "devnet";
  const [isBusy, setIsBusy] = useState(false);
  const [knowsRisk, setKnowsRisk] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const login = async (enter: () => Promise<void>) => {
    setIsBusy(true);
    setProblem(null);
    try {
      await enter();
      if (!isDemo) accounts.acceptRisk();
      onDone();
    } catch (error) {
      setProblem(error instanceof LoginError ? error.message : "Login was cancelled");
      setIsBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-2.5">
      {isDemo ? (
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
      ) : (
        <RiskCheck isChecked={knowsRisk} onChange={setKnowsRisk} />
      )}
      <h3 className="px-1 pt-2 font-semibold">Your own wallet</h3>
      <WalletList
        options={isDemo ? options : options.filter(({ canSend }) => canSend)}
        isDisabled={isBusy || (!isDemo && !knowsRisk)}
        onPick={(name) => login(() => accounts.loginWith(name))}
      />
      <p role="status" className="px-1 pt-1 text-sm text-muted">
        {problem ? (
          <span className="font-semibold text-red">{problem}</span>
        ) : isDemo ? (
          "Login only shows us your address. Everything here is on devnet, with test money."
        ) : (
          "Login only shows us your address. Use a wallet with a small amount, not your savings."
        )}
      </p>
    </div>
  );
}

function LoggedIn({ account, onDone }: { account: Account; onDone: () => void }) {
  const raids = useRaids();
  const network = useNetwork();
  const [balance, setBalance] = useState<number | "unknown" | null>(null);
  const [isCopied, setIsCopied] = useState(false);

  useEffect(() => {
    let isCurrent = true;
    raids.balance().then(
      (found) => {
        if (isCurrent) setBalance(found);
      },
      (error: unknown) => {
        console.warn("The balance is not readable", error);
        if (isCurrent) setBalance("unknown");
      },
    );
    return () => {
      isCurrent = false;
    };
  }, [raids, account.address]);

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
        <span className="text-sm text-muted">{networkLabels[network]} balance</span>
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
