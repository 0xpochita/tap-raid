const WINDOW = 10_500;
const PUBLIC_HOSTS = ["api.devnet.solana.com", "api.mainnet-beta.solana.com"];
const PUBLIC_TOTAL = 30;
const TOO_MANY = 429;
const RETRIES = 4;
const RETRY_PAUSE = 700;
const SLOT_PAUSE = 100;

const publicLimits: Record<string, number> = {
  getSignaturesForAddress: 8,
  getTransaction: 9,
};

export const isPublicRpc = (rpc: string) => PUBLIC_HOSTS.includes(new URL(rpc).hostname);

const pause = (milliseconds: number) =>
  new Promise((resolve) => setTimeout(resolve, milliseconds));

export class RpcBudget {
  #limits: Record<string, number>;
  #total: number;
  #used = new Map<string, number[]>();
  #sent: number[] = [];

  constructor(rpc: string) {
    const isPublic = isPublicRpc(rpc);
    this.#limits = isPublic ? publicLimits : {};
    this.#total = isPublic ? PUBLIC_TOTAL : Infinity;
  }

  take(method: string, now = Date.now()) {
    const limit = this.#limits[method];
    if (limit === undefined) return true;
    const recent = (this.#used.get(method) ?? []).filter((at) => now - at < WINDOW);
    const isAllowed = recent.length < limit;
    this.#used.set(method, isAllowed ? [...recent, now] : recent);
    return isAllowed;
  }

  left(now = Date.now()) {
    this.#sent = this.#sent.filter((at) => now - at < WINDOW);
    return this.#total - this.#sent.length;
  }

  fetch = async (input: string | URL | Request, init?: RequestInit): Promise<Response> => {
    for (let attempt = 1; ; attempt++) {
      while (this.left() <= 0) await pause(SLOT_PAUSE);
      this.#sent.push(Date.now());
      const response = await fetch(input, init);
      if (response.status !== TOO_MANY || attempt > RETRIES) return response;
      await pause(RETRY_PAUSE * attempt);
    }
  };
}
