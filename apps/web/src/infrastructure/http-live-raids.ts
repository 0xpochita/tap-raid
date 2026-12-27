import type {
  LiveRaidGateway,
  Outcome,
  UnsignedOrder,
} from "@/application/live-raid";
import { accounts } from "./browser-accounts";
import { exploreOn } from "./explorer";

const BASE = "/api/devnet";

export class LiveRaidError extends Error {}

function currentAddress() {
  const { account } = accounts.read();
  if (!account) throw new LiveRaidError("Login first");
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

async function order(path: string, fields: Record<string, unknown> = {}): Promise<Outcome> {
  const owner = currentAddress();
  const unsigned = await call<UnsignedOrder>(path, { ...fields, owner });
  if (unsigned.status === "refused") return unsigned;
  const { message, seal } = unsigned;
  const signature = await accounts.sign(message);
  return call<Outcome>("/transactions", { owner, message, seal, signature });
}

export const liveRaids: LiveRaidGateway = {
  list: () => call("/raids"),
  read: (pool) => call(`/raids/${pool}`),
  balance: async () => call(`/wallets/${currentAddress()}`),
  tap: (pool, tap) => order(`/raids/${pool}/taps`, tap),
  sell: (pool) => order(`/raids/${pool}/sales`),
  quotePlayToken: async (sol) =>
    (await call<{ received: number }>(`/play-token?sol=${sol}`)).received,
  buyPlayToken: (sol) => order("/play-token", { sol }),
  fund: async () => call("/faucet", { owner: currentAddress() }),
  explore: (kind, address) => exploreOn("devnet", kind, address),
};
