import { CpAmm } from "@meteora-ag/cp-amm-sdk";
import {
  DAMM_V2_MIGRATION_FEE_ADDRESS,
  DynamicBondingCurveClient,
  SwapMode,
} from "@meteora-ag/dynamic-bonding-curve-sdk";
import type { PoolConfig } from "@meteora-ag/dynamic-bonding-curve-sdk";
import { Connection, PublicKey, VersionedTransaction } from "@solana/web3.js";
import type { Transaction } from "@solana/web3.js";
import BN from "bn.js";
import { miniBoss } from "../src/domain/curve.ts";
import { ChainReader } from "../src/infrastructure/meteora/chain-reader.ts";
import type { PoolState } from "../src/infrastructure/meteora/chain-reader.ts";
import { buildSwap } from "../src/infrastructure/meteora/dbc-swap.ts";
import { assertNetwork } from "../src/infrastructure/meteora/networks.ts";
import { raidConfig } from "../src/infrastructure/meteora/raid-config.ts";
import { RpcBudget } from "../src/infrastructure/meteora/rpc-budget.ts";

const RPC = process.env.DEVNET_RPC_URL ?? "https://api.devnet.solana.com";
const CONFIG = new PublicKey("8adBojzBxRGuhtEiYbivEW1CqkZkWmvhN5fiNZXXCsNa");
const WON_RAID = new PublicKey("4ehs3Hv7w7NJgQRt9LLTD8c5hZiUz86AiPpmEd3HfpkQ");
const FUNDED_WALLET = new PublicKey("cQYcRNs146fDP2FA83iipD8zVMWHCrsvk88dRkTNSiv");
const SMALL_TAP = new BN(1_000_000);
const ANY_COINS = new BN(1);
const TOO_MANY_COINS = new BN("900000000000000");

const budget = new RpcBudget(RPC);
const connection = new Connection(RPC, { commitment: "confirmed", fetch: budget.fetch });
const reader = new ChainReader(connection, budget);
const client = new DynamicBondingCurveClient(connection, "confirmed");
let failures = 0;

function report(claim: string, isTrue: boolean, detail: string) {
  if (!isTrue) failures += 1;
  console.log(`${isTrue ? "ok  " : "FAIL"}  ${claim}: ${detail}`);
}

const curveOf = ({ sqrtStartPrice, curve }: Pick<PoolConfig, "sqrtStartPrice" | "curve">) =>
  [sqrtStartPrice, ...curve.flatMap(({ sqrtPrice, liquidity }) => [sqrtPrice, liquidity])]
    .map(String)
    .filter((number) => number !== "0")
    .join();

function checkConfig(config: PoolConfig) {
  const expected = raidConfig(miniBoss);
  const { baseFee } = config.poolFees;
  const wanted = expected.poolFees.baseFee;
  report("The curve on chain is the curve in the code", curveOf(config) === curveOf(expected), "16 segments");
  report(
    "The fee melts from 20% to 1% in 36 steps",
    baseFee.cliffFeeNumerator.eq(wanted.cliffFeeNumerator) &&
      baseFee.firstFactor === wanted.firstFactor &&
      baseFee.secondFactor.eq(wanted.secondFactor) &&
      baseFee.thirdFactor.eq(wanted.thirdFactor) &&
      baseFee.baseFeeMode === wanted.baseFeeMode,
    "fee scheduler, 5 seconds a step",
  );
  report(
    "The boss falls at 0.2532 SOL",
    config.migrationQuoteThreshold.eq(expected.migrationQuoteThreshold),
    `${config.migrationQuoteThreshold} lamports`,
  );
  const locked =
    config.partnerPermanentLockedLiquidityPercentage +
    config.creatorPermanentLockedLiquidityPercentage;
  report("All liquidity will be locked", locked === 100, `${locked}%`);
}

async function checkWonRaid(pool: PoolState, config: PoolConfig) {
  report("The $ELF raid was won and moved", Boolean(pool.isMigrated), WON_RAID.toBase58());
  const address = reader.normalPoolOf(pool, config);
  const { liquidity, permanentLockLiquidity } = await new CpAmm(connection).fetchPoolState(
    new PublicKey(address),
  );
  report("Its DAMM v2 liquidity is locked for good", liquidity.eq(permanentLockLiquidity), address);
}

async function checkRejection(claim: string, transaction: Transaction, error: string) {
  transaction.feePayer = FUNDED_WALLET;
  transaction.recentBlockhash = (await connection.getLatestBlockhash("confirmed")).blockhash;
  const { value } = await connection.simulateTransaction(
    new VersionedTransaction(transaction.compileMessage()),
    { sigVerify: false, replaceRecentBlockhash: true },
  );
  const found = /Error Code: (\w+)\. Error Number: (\d+)/.exec(value.logs?.join("\n") ?? "");
  const answer = found ? `${found[1]} (${found[2]})` : JSON.stringify(value.err);
  report(claim, found?.[1] === error, `rejected with ${answer}`);
}

const tap = (address: PublicKey, pool: PoolState, minimumAmountOut: BN) =>
  buildSwap(reader.program, {
    owner: FUNDED_WALLET,
    address,
    pool,
    swapBaseForQuote: false,
    swapMode: SwapMode.PartialFill,
    amountIn: SMALL_TAP,
    minimumAmountOut,
  });

async function checkLiveRaid(address: PublicKey, pool: PoolState, config: PoolConfig) {
  await checkRejection(
    "A tap that would get too few coins",
    await tap(address, pool, TOO_MANY_COINS),
    "ExceededSlippage",
  );
  const { transaction } = await client.migration.migrateToDammV2({
    payer: FUNDED_WALLET,
    pool: address,
    dammConfig: DAMM_V2_MIGRATION_FEE_ADDRESS[config.migrationFeeOption],
  });
  await checkRejection("Graduating before the boss falls", transaction, "NotPermitToDoThisAction");
}

await assertNetwork(connection, "devnet");
const config = await reader.readConfig(CONFIG);
checkConfig(config);
const { pool: won } = await reader.readPool(WON_RAID);
if (!won) throw new Error("The $ELF pool is not readable");
await checkWonRaid(won, config);
await checkRejection("A tap after the boss fell", await tap(WON_RAID, won, ANY_COINS), "PoolIsCompleted");
const pools = await client.state.getPoolsByConfig(CONFIG);
const live = pools.find(({ account }) =>
  account.poolState.quoteReserve.lt(config.migrationQuoteThreshold),
);
if (live) await checkLiveRaid(live.publicKey, live.account.poolState, config);
else console.log("skip  No raid is running, so two rejections were not checked");
console.log(failures === 0 ? "\nAll checks passed. Nothing was signed or sent." : `\n${failures} failed.`);
process.exitCode = failures === 0 ? 0 : 1;
