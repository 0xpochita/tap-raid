import { LoginError } from "@/application/account";
import type { Career } from "@/application/career";
import type { LiveRaidGateway, Outcome, UnsignedOrder } from "@/application/live-raid";
import { accounts } from "./browser-accounts";
import { exploreOn } from "./explorer";

const BASE = "/api/devnet";

export class LiveRaidError extends Error {}

function currentAddress() {
  const { account } = accounts.read();
  if (!account) throw new LoginError("Login first");
  return account.address;
}

async function call<Answer>(path: string, fields?: Record<string, unknown>): Promise<Answer> {
  const response = await fetch(
    `${BASE}${path}`,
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

async function complete(order: UnsignedOrder): Promise<Outcome> {
  if (order.status === "refused") return order;
  const { transaction, seal } = order;
  const signature = await accounts.sign(transaction);
  return call<Outcome>("/transactions", { transaction, seal, signature });
}

const order = async (path: string, fields: Record<string, unknown> = {}) =>
  complete(await call<UnsignedOrder>(path, { ...fields, owner: currentAddress() }));

export const readCareer = (address: string) =>
  call<{ career: Career; rank: number } | null>(`/raiders/${address}`);

export const liveRaids: LiveRaidGateway = {
  read: (pool) => call(`/raids/${pool}`),
  balance: async () => (await call<{ sol: number }>(`/wallets/${currentAddress()}`)).sol,
  holding: async (pool) =>
    (await call<{ coins: number }>(`/raids/${pool}/holdings/${currentAddress()}`)).coins,
  tap: (pool, tap) => order(`/raids/${pool}/taps`, tap),
  sell: (pool) => order(`/raids/${pool}/sales`),
  graduate: (pool) => call(`/raids/${pool}/graduation`, {}),
  launch: async (coin) => {
    const launch = await call<{ pool: string; order: UnsignedOrder }>("/raids", {
      ...coin,
      owner: currentAddress(),
    });
    return { pool: launch.pool, outcome: await complete(launch.order) };
  },
  fund: () => call("/faucet", { owner: currentAddress() }),
  explore: (kind, address) => exploreOn("devnet", kind, address),
};
