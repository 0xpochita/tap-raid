import { CpAmm, SwapMode as DammSwapMode, getCurrentPoint, getTokenProgram } from "@meteora-ag/cp-amm-sdk";
import { DynamicBondingCurveClient, SwapMode } from "@meteora-ag/dynamic-bonding-curve-sdk";
import type { PoolConfig } from "@meteora-ag/dynamic-bonding-curve-sdk";
import { AccountLayout, NATIVE_MINT, getAssociatedTokenAddressSync } from "@solana/spl-token";
import {
  Connection,
  Keypair,
  LAMPORTS_PER_SOL,
  PublicKey,
  SystemProgram,
  Transaction,
} from "@solana/web3.js";
import BN from "bn.js";
import type {
  LiveRaidState,
  LaunchOrder,
  Outcome,
  Refusal,
  SignedOrder,
  TapOrder,
  UnsignedOrder,
} from "../../application/live-raid.ts";
import { columnAt, createCurve, miniBoss } from "../../domain/curve.ts";
import type { NetworkName } from "../../domain/network.ts";
import { launchCost } from "../../domain/launch.ts";
import { planTap } from "../../domain/live-tap.ts";
import { picturePath, pictureUri, readPicture } from "../../domain/pictures.ts";
import { ChainReader, toUnits } from "./chain-reader.ts";
import type { PoolState } from "./chain-reader.ts";
import { Confirmations } from "./confirmations.ts";
import { buildSwap } from "./dbc-swap.ts";
import { buildGraduation, buildPool } from "./launch.ts";
import { assertNetwork } from "./networks.ts";
import { RpcBudget } from "./rpc-budget.ts";
import { QUOTE_DECIMALS, TOKEN_DECIMALS, followsRules } from "./raid-config.ts";
import { SealedOrders } from "./sealed-orders.ts";
import { SolPrice } from "../sol-price.ts";
import { WalletOrders } from "./wallet-orders.ts";

const STATE_LIFE = 1_400;
const LIST_LIFE = 8_000;
const MILLISECONDS = 1_000;
const SPARE_FOR_TAPS = 10;
const UNIT = 10 ** TOKEN_DECIMALS;
const SLIPPAGE_BPS = 100;
const SOL_DECIMALS = QUOTE_DECIMALS.SOL;
const DEFAULT_PICTURE = "gift";
const LISTED_RAIDS = 24;
const FEE_RESERVE_SOL = 0.005;
const GIFT_SOL = 0.05;
const ENOUGH_SOL = 0.02;
const SERVER_RESERVE_SOL = 0.1;
const GIFTS_PER_WINDOW = 20;
const GIFT_WINDOW = 600_000;
const GRADUATION_PAUSE = 20_000;

const refuse = (reason: Refusal) => ({ status: "refused" as const, reason });

const toBase = (amount: number, unit = UNIT) => new BN(Math.floor(amount * unit).toString());

export type RaidSettings = {
  network: NetworkName;
  rpc: string;
  wallet: Uint8Array | null;
  raidConfig: string;
};

type Cached<Value> = { at: number; readAt: number; value: Promise<Value> };

const keepTime = (state: LiveRaidState, readAt: number): LiveRaidState => ({
  ...state,
  now: state.now + (Date.now() - readAt) / MILLISECONDS,
});

type Raid = { pool: PoolState; config: PoolConfig; now: number };

export class OnchainRaids {
  readonly network: NetworkName;
  #connection: Connection;
  #budget: RpcBudget;
  #reader: ChainReader;
  #client: DynamicBondingCurveClient;
  #orders: SealedOrders | WalletOrders;
  #server: { wallet: Keypair; orders: SealedOrders } | null;
  #confirmations: Confirmations;
  #configKey: PublicKey;
  #ready: Promise<{ config: PoolConfig }> | null = null;
  #states = new Map<string, Cached<LiveRaidState>>();
  #list: Cached<LiveRaidState[]> | null = null;
  #finished = new Map<string, LiveRaidState>();
  #graduations = new Map<string, Promise<Outcome>>();
  #won = new Map<string, number>();
  #gifts: number[] = [];
  #price = new SolPrice();

  constructor({ network, rpc, wallet, raidConfig }: RaidSettings) {
    this.network = network;
    this.#budget = new RpcBudget(rpc);
    this.#connection = new Connection(rpc, {
      commitment: "confirmed",
      disableRetryOnRateLimit: true,
      fetch: this.#budget.fetch,
    });
    this.#reader = new ChainReader(this.#connection, this.#budget);
    this.#client = new DynamicBondingCurveClient(this.#connection, "confirmed");
    this.#confirmations = new Confirmations(this.#connection);
    this.#server = wallet && {
      wallet: Keypair.fromSecretKey(wallet),
      orders: new SealedOrders(this.#connection, wallet),
    };
    this.#orders = this.#server?.orders ?? new WalletOrders(this.#connection);
    this.#configKey = new PublicKey(raidConfig);
  }

  #prepare() {
    this.#ready ??= this.#check().catch((error: unknown) => {
      this.#ready = null;
      throw error;
    });
    return this.#ready;
  }

  async #check() {
    await assertNetwork(this.#connection, this.network);
    const config = await this.#reader.readConfig(this.#configKey);
    if (!config.quoteMint.equals(NATIVE_MINT)) throw new Error("The raid config is not paid in SOL");
    if (!followsRules(config)) throw new Error("The raid config has other rules than the game");
    return { config };
  }

  #curveOf = (config: PoolConfig) =>
    createCurve({ ...miniBoss, target: toUnits(config.migrationQuoteThreshold, LAMPORTS_PER_SOL) });

  async #describe(address: PublicKey, pool: PoolState, config: PoolConfig) {
    const { name, symbol, uri } = await this.#reader.readName(pool.baseMint);
    const target = toUnits(config.migrationQuoteThreshold, LAMPORTS_PER_SOL);
    const raised = Math.min(target, toUnits(pool.quoteReserve, LAMPORTS_PER_SOL));
    const isMigrated = Boolean(pool.isMigrated);
    return {
      pool: address.toBase58(),
      name,
      symbol,
      picture: picturePath(readPicture(uri) ?? DEFAULT_PICTURE),
      startedAt: Number(pool.activationPoint.toString()),
      raised: isMigrated ? target : raised,
      target,
      isOver: isMigrated || raised >= target,
    };
  }

  async list() {
    const isOld = !this.#list || Date.now() - this.#list.at > LIST_LIFE;
    if (!this.#list || (isOld && this.#budget.left() > SPARE_FOR_TAPS)) {
      const before = this.#list;
      const value = this.#readList();
      this.#list = { at: Date.now(), readAt: Date.now(), value };
      value.catch(() => {
        if (this.#list?.value === value) this.#list = before;
      });
    }
    const { value, readAt } = this.#list;
    const [states, dollarsPerSol] = await Promise.all([value, this.#price.read()]);
    return states.map((state) => ({ ...keepTime(state, readAt), dollarsPerSol }));
  }

  async #readList() {
    const { config } = await this.#prepare();
    const [pools, now] = await Promise.all([
      this.#client.state.getPoolsByConfig(this.#configKey),
      this.#reader.readClock(),
    ]);
    const startOf = ({ account }: (typeof pools)[number]) =>
      Number(account.poolState.activationPoint);
    const newest = pools.sort((first, second) => startOf(second) - startOf(first));
    return Promise.all(
      newest
        .slice(0, LISTED_RAIDS)
        .map(({ publicKey, account }) =>
          this.#stateOf(publicKey, account.poolState, config, now),
        ),
    );
  }

  async read(pool: PublicKey) {
    const [state, dollarsPerSol] = await Promise.all([this.#readRecent(pool), this.#price.read()]);
    return { ...state, dollarsPerSol };
  }

  async #readRecent(pool: PublicKey) {
    const key = pool.toBase58();
    const finished = this.#finished.get(key);
    if (finished) return finished;
    const cached = this.#states.get(key);
    const isFresh = cached && Date.now() - cached.at < STATE_LIFE;
    if (cached && (isFresh || this.#budget.left() <= SPARE_FOR_TAPS)) {
      return keepTime(await cached.value, cached.readAt);
    }
    const value = this.#readState(pool);
    this.#states.set(key, { at: Date.now(), readAt: Date.now(), value });
    value.catch(() => {
      if (this.#states.get(key)?.value !== value) return;
      if (cached) this.#states.set(key, cached);
      else this.#states.delete(key);
    });
    return value;
  }

  async #readRaid(address: PublicKey, others: PublicKey[] = []) {
    const { config } = await this.#prepare();
    const read = await this.#reader.readPool(address, others);
    if (!read.pool?.config.equals(this.#configKey)) return null;
    return { ...read, pool: read.pool, config };
  }

  #remember(address: PublicKey, { pool, config, now }: Raid) {
    const key = address.toBase58();
    const value = this.#stateOf(address, pool, config, now);
    this.#states.set(key, { at: Date.now(), readAt: Date.now(), value });
    value.catch(() => this.#states.delete(key));
  }

  async #readState(address: PublicKey): Promise<LiveRaidState> {
    const raid = await this.#readRaid(address);
    if (!raid) throw new UnknownRaidError();
    return this.#stateOf(address, raid.pool, raid.config, raid.now);
  }

  async #stateOf(
    address: PublicKey,
    pool: PoolState,
    config: PoolConfig,
    now: number,
  ): Promise<LiveRaidState> {
    const known = this.#finished.get(address.toBase58());
    if (known) return known;
    const [summary, { swaps, isComplete }] = await Promise.all([
      this.#describe(address, pool, config),
      this.#reader.readSwaps(address, pool),
    ]);
    const finished = Number(pool.finishCurveTimestamp.toString());
    const state = {
      ...summary,
      now,
      finishedAt: finished > 0 ? finished : null,
      normalPool: pool.isMigrated ? this.#reader.normalPoolOf(pool, config) : null,
      dollarsPerSol: null,
      swaps,
    };
    if (state.normalPool) this.#won.delete(state.pool);
    else if (state.isOver && !this.#won.has(state.pool)) this.#won.set(state.pool, 0);
    if (state.normalPool && isComplete) this.#finished.set(state.pool, state);
    return state;
  }

  async balance(owner: PublicKey) {
    await this.#prepare();
    return (await this.#connection.getBalance(owner)) / LAMPORTS_PER_SOL;
  }

  async tap(
    address: PublicKey,
    owner: PublicKey,
    { row, column, amount, isStrike }: TapOrder,
  ): Promise<UnsignedOrder> {
    const { config } = await this.#prepare();
    const raid = await this.#readRaid(address, [owner]);
    if (!raid) return refuse("failed");
    const { pool, now, others } = raid;
    this.#remember(address, raid);
    if (pool.isMigrated) return refuse("over");
    const plan = planTap(this.#curveOf(config), {
      row,
      column,
      amount,
      isStrike,
      raised: toUnits(pool.quoteReserve, LAMPORTS_PER_SOL),
      currentColumn: columnAt(now - Number(pool.activationPoint.toString())),
      balance: (others[0]?.lamports ?? 0) / LAMPORTS_PER_SOL - FEE_RESERVE_SOL,
    });
    if (typeof plan === "string") return refuse(plan);

    const swap = {
      swapBaseForQuote: false,
      swapMode: SwapMode.PartialFill,
      amountIn: toBase(plan.offered, LAMPORTS_PER_SOL),
    } as const;
    const minimumAmountOut = toBase(plan.minimumTokens);
    if (swap.amountIn.isZero() || minimumAmountOut.isZero()) return refuse("price");
    const quote = this.#client.pool.swapQuote2({
      virtualPool: { poolState: pool },
      config,
      hasReferral: false,
      eligibleForFirstSwapWithMinFee: false,
      currentPoint: new BN(now),
      ...swap,
    });
    if (quote.outputAmount.lt(minimumAmountOut)) return refuse("price");
    const transaction = await buildSwap(this.#reader.program, {
      owner,
      address,
      pool,
      minimumAmountOut,
      ...swap,
    });
    return this.#orders.prepare(transaction, owner);
  }

  async sell(address: PublicKey, owner: PublicKey): Promise<UnsignedOrder> {
    const found = await this.#readRaid(address);
    if (!found) return refuse("failed");
    const raid = await this.#readRaid(address, [
      getAssociatedTokenAddressSync(found.pool.baseMint, owner),
    ]);
    if (!raid) return refuse("failed");
    const { pool, config, now, others } = raid;
    const amountIn = others[0]
      ? new BN(AccountLayout.decode(others[0].data).amount.toString())
      : new BN(0);
    if (amountIn.isZero()) return refuse("nothing");
    if (pool.isMigrated) return this.#sellOnNormalPool(owner, pool, config, amountIn);
    if (pool.quoteReserve.gte(config.migrationQuoteThreshold)) return refuse("over");
    const swap = { swapBaseForQuote: true, swapMode: SwapMode.ExactIn, amountIn } as const;
    const { minimumAmountOut } = this.#client.pool.swapQuote2({
      virtualPool: { poolState: pool },
      config,
      hasReferral: false,
      eligibleForFirstSwapWithMinFee: false,
      currentPoint: new BN(now),
      slippageBps: SLIPPAGE_BPS,
      ...swap,
    });
    if (!minimumAmountOut || minimumAmountOut.isZero()) return refuse("price");
    const transaction = await buildSwap(this.#reader.program, {
      owner,
      address,
      pool,
      minimumAmountOut,
      ...swap,
    });
    return this.#orders.prepare(transaction, owner);
  }

  async #sellOnNormalPool(
    owner: PublicKey,
    pool: PoolState,
    config: PoolConfig,
    amountIn: BN,
  ): Promise<UnsignedOrder> {
    const address = new PublicKey(this.#reader.normalPoolOf(pool, config));
    const market = new CpAmm(this.#connection);
    const poolState = await market.fetchPoolState(address);
    const isCoinA = poolState.tokenAMint.equals(pool.baseMint);
    const swap = { swapMode: DammSwapMode.ExactIn, amountIn } as const;
    const { minimumAmountOut } = market.getQuote2({
      inputTokenMint: pool.baseMint,
      slippage: SLIPPAGE_BPS,
      currentPoint: await getCurrentPoint(this.#connection, poolState.activationType),
      poolState,
      tokenADecimal: isCoinA ? TOKEN_DECIMALS : SOL_DECIMALS,
      tokenBDecimal: isCoinA ? SOL_DECIMALS : TOKEN_DECIMALS,
      hasReferral: false,
      ...swap,
    });
    if (!minimumAmountOut || minimumAmountOut.isZero()) return refuse("price");
    const transaction = await market.swap2({
      payer: owner,
      pool: address,
      inputTokenMint: pool.baseMint,
      outputTokenMint: config.quoteMint,
      tokenAMint: poolState.tokenAMint,
      tokenBMint: poolState.tokenBMint,
      tokenAVault: poolState.tokenAVault,
      tokenBVault: poolState.tokenBVault,
      tokenAProgram: getTokenProgram(poolState.tokenAFlag),
      tokenBProgram: getTokenProgram(poolState.tokenBFlag),
      referralTokenAccount: null,
      minimumAmountOut,
      ...swap,
    });
    return this.#orders.prepare(transaction, owner);
  }

  async holding(address: PublicKey, owner: PublicKey) {
    const raid = await this.#readRaid(address);
    if (!raid) throw new UnknownRaidError();
    const account = await this.#connection.getAccountInfo(
      getAssociatedTokenAddressSync(raid.pool.baseMint, owner),
    );
    return account ? toUnits(AccountLayout.decode(account.data).amount) : 0;
  }

  async launch(owner: PublicKey, { name, symbol, picture, hasOpeningBuy }: LaunchOrder) {
    const { config } = await this.#prepare();
    const curve = this.#curveOf(config);
    const balance = await this.balance(owner);
    if (balance < launchCost(curve, hasOpeningBuy)) return { pool: "", order: refuse("no-cash") };
    const launch = await buildPool(this.#connection, owner, {
      config: this.#configKey,
      quoteMint: NATIVE_MINT,
      coin: { name, symbol, uri: pictureUri(picture) },
      openingOn: hasOpeningBuy ? curve : null,
    });
    return {
      pool: launch.pool.toBase58(),
      order: await this.#orders.prepare(launch.transaction, owner, launch.signers),
    };
  }

  graduate(address: PublicKey) {
    const key = address.toBase58();
    const running = this.#graduations.get(key);
    if (running) return running;
    const graduation = this.#graduate(address).finally(() => this.#graduations.delete(key));
    this.#graduations.set(key, graduation);
    return graduation;
  }

  async graduation(address: PublicKey, owner: PublicKey): Promise<UnsignedOrder> {
    const refusal = this.#whyNotGraduate(await this.#readRaid(address));
    if (refusal) return refuse(refusal);
    const { transaction, signers } = await buildGraduation(this.#connection, owner, address);
    return this.#orders.prepare(transaction, owner, signers);
  }

  async graduateWonRaids() {
    if (!this.#server) return;
    for (const [pool, triedAt] of this.#won) {
      if (Date.now() - triedAt < GRADUATION_PAUSE) continue;
      this.#won.set(pool, Date.now());
      try {
        const outcome = await this.graduate(new PublicKey(pool));
        const isMoved = outcome.status === "done" || outcome.reason === "nothing";
        if (isMoved) this.#won.delete(pool);
        else console.warn("A won raid did not move to DAMM v2 yet", pool, outcome.reason);
      } catch (error) {
        console.warn("A won raid did not move to DAMM v2 yet", pool, error);
      }
    }
  }

  #whyNotGraduate(raid: Raid | null): Refusal | null {
    if (!raid) return "failed";
    if (raid.pool.isMigrated) return "nothing";
    return raid.pool.quoteReserve.lt(raid.config.migrationQuoteThreshold) ? "failed" : null;
  }

  async #graduate(address: PublicKey): Promise<Outcome> {
    if (!this.#server) return refuse("failed");
    const refusal = this.#whyNotGraduate(await this.#readRaid(address));
    if (refusal) return refuse(refusal);
    const { wallet, orders } = this.#server;
    const payer = wallet.publicKey;
    const { transaction, signers } = await buildGraduation(this.#connection, payer, address);
    transaction.feePayer = payer;
    transaction.recentBlockhash = (
      await this.#connection.getLatestBlockhash("confirmed")
    ).blockhash;
    transaction.sign(wallet, ...signers);
    const outcome = await orders.send(transaction);
    this.#forget();
    return outcome;
  }

  #forget() {
    for (const state of this.#states.values()) state.at = 0;
    if (this.#list) this.#list.at = 0;
  }

  async submit(order: SignedOrder): Promise<Outcome> {
    await this.#prepare();
    if (!this.#server) return refuse("failed");
    return this.#notice(await this.#server.orders.submit(order));
  }

  async confirm(signature: string): Promise<Outcome> {
    await this.#prepare();
    return this.#notice(await this.#confirmations.waitFor(signature));
  }

  async #notice(outcome: Outcome) {
    if (outcome.status === "done") {
      await this.#reader
        .noteTransaction(outcome.signature)
        .catch((error: unknown) => console.warn("A new trade is not readable yet", error));
      this.#forget();
    }
    return outcome;
  }

  async fund(owner: PublicKey): Promise<Outcome> {
    await this.#prepare();
    if (!this.#server) return refuse("failed");
    const { wallet, orders } = this.#server;
    const recent = this.#gifts.filter((at) => Date.now() - at < GIFT_WINDOW);
    if (recent.length >= GIFTS_PER_WINDOW) return refuse("busy");
    this.#gifts = [...recent, Date.now()];
    const [player, server] = await this.#connection.getMultipleAccountsInfo([
      owner,
      wallet.publicKey,
    ]);
    if ((player?.lamports ?? 0) >= ENOUGH_SOL * LAMPORTS_PER_SOL) return refuse("nothing");
    if ((server?.lamports ?? 0) < SERVER_RESERVE_SOL * LAMPORTS_PER_SOL) return refuse("busy");
    const transaction = new Transaction().add(
      SystemProgram.transfer({
        fromPubkey: wallet.publicKey,
        toPubkey: owner,
        lamports: GIFT_SOL * LAMPORTS_PER_SOL,
      }),
    );
    transaction.feePayer = wallet.publicKey;
    transaction.recentBlockhash = (
      await this.#connection.getLatestBlockhash("confirmed")
    ).blockhash;
    transaction.sign(wallet);
    return orders.send(transaction);
  }
}

export class UnknownRaidError extends Error {}
