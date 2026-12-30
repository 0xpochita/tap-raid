import { LoginError, accountOn } from "@/application/account";
import type { Career } from "@/application/career";
import type { LiveRaidGateway, Outcome, UnsignedOrder } from "@/application/live-raid";
import type { NetworkName } from "@/domain/network";
import { accounts } from "./browser-accounts";
import { exploreOn } from "./explorer";
import { isRejection } from "./wallet-standard";

export class LiveRaidError extends Error {}

type RaidsClient = LiveRaidGateway & {
  career(address: string): Promise<{ career: Career; rank: number } | null>;
};

const cancelled: Outcome = { status: "refused", reason: "cancelled" };

function createRaids(network: NetworkName): RaidsClient {
  const currentAddress = () => {
    const account = accountOn(accounts.read(), network);
    if (!account) throw new LoginError("Login first");
    return account.address;
  };

  async function call<Answer>(path: string, fields?: Record<string, unknown>): Promise<Answer> {
    const response = await fetch(
      `/api/${network}${path}`,
      fields && {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(fields),
      },
    );
    const answer = await response.json();
    if (!response.ok) throw new LiveRaidError(answer.error);
    return answer;
  }

  const askWallet = (transaction: string) =>
    network === "mainnet" ? accounts.signAndSend(transaction) : accounts.sign(transaction);

  async function complete(order: UnsignedOrder): Promise<Outcome> {
    if (order.status === "refused") return order;
    const { transaction, seal } = order;
    let signature: string;
    try {
      signature = await askWallet(transaction);
    } catch (error) {
      if (isRejection(error)) return cancelled;
      throw error;
    }
    return network === "mainnet"
      ? call<Outcome>(`/transactions/${signature}`)
      : call<Outcome>("/transactions", { transaction, seal, signature });
  }

  const order = async (path: string, fields: Record<string, unknown> = {}) =>
    complete(await call<UnsignedOrder>(path, { ...fields, owner: currentAddress() }));

  return {
    career: (address) => call(`/raiders/${address}`),
    read: (pool) => call(`/raids/${pool}`),
    balance: async () => (await call<{ sol: number }>(`/wallets/${currentAddress()}`)).sol,
    holding: async (pool) =>
      (await call<{ coins: number }>(`/raids/${pool}/holdings/${currentAddress()}`)).coins,
    tap: (pool, tap) => order(`/raids/${pool}/taps`, tap),
    sell: (pool) => order(`/raids/${pool}/sales`),
    graduate: (pool) =>
      network === "mainnet"
        ? order(`/raids/${pool}/graduation`)
        : call(`/raids/${pool}/graduation`, {}),
    launch: async (coin) => {
      const launch = await call<{ pool: string; order: UnsignedOrder }>("/raids", {
        ...coin,
        owner: currentAddress(),
      });
      return { pool: launch.pool, outcome: await complete(launch.order) };
    },
    fund: () => call("/faucet", { owner: currentAddress() }),
    explore: (kind, address) => exploreOn(network, kind, address),
  };
}

const clients: Record<NetworkName, RaidsClient> = {
  mainnet: createRaids("mainnet"),
  devnet: createRaids("devnet"),
};

export const raidsFor = (network: NetworkName) => clients[network];
