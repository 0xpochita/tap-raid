# DBC launch flow

config → pool → swaps → threshold reached → migration → DAMM v2 pool

Code targets `@meteora-ag/dynamic-bonding-curve-sdk@2.0.0` with web3.js v1. Every block is a complete
module and was type-checked on 2026-12-27. Method details: official skill, `references/dbc.md`.

## Roles

| Role | Set in | Gets |
|---|---|---|
| Partner | config `feeClaimer` | Partner share of fees and liquidity |
| Creator | pool `poolCreator` | Creator share of fees and liquidity |
| Leftover receiver | config `leftoverReceiver` | Unsold base tokens after migration |

One config serves many pools. A launchpad makes one config and reuses it.

## 1. Config and pool

Both builders return an unsigned transaction. The config keypair and the mint keypair must sign too.

```ts
import { Connection, Keypair, PublicKey, Transaction } from "@solana/web3.js";
import { DynamicBondingCurveClient } from "@meteora-ag/dynamic-bonding-curve-sdk";
import type { ConfigParameters } from "@meteora-ag/dynamic-bonding-curve-sdk";

type ConfigRequest = {
  payer: PublicKey;
  feeClaimer: PublicKey;
  leftoverReceiver: PublicKey;
  quoteMint: PublicKey;
  curve: ConfigParameters;
};

export async function buildConfig(connection: Connection, request: ConfigRequest) {
  const { curve, ...accounts } = request;
  const client = new DynamicBondingCurveClient(connection, "confirmed");
  const config = Keypair.generate();
  const transaction = await client.partner.createConfig2({
    config: config.publicKey,
    ...accounts,
    ...curve,
  });
  return { transaction, signers: [config] };
}

type PoolRequest = {
  payer: PublicKey;
  poolCreator: PublicKey;
  config: PublicKey;
  name: string;
  symbol: string;
  uri: string;
};

export async function buildPool(connection: Connection, request: PoolRequest) {
  const client = new DynamicBondingCurveClient(connection, "confirmed");
  const mint = Keypair.generate();
  const transaction = await client.creator.createPool({ ...request, baseMint: mint.publicKey });
  return { transaction, signers: [mint] };
}

export async function simulate(connection: Connection, transaction: Transaction, payer: PublicKey) {
  transaction.feePayer = payer;
  transaction.recentBlockhash = (await connection.getLatestBlockhash("confirmed")).blockhash;
  const { value } = await connection.simulateTransaction(transaction);
  return { error: value.err, logs: value.logs ?? [], units: value.unitsConsumed };
}
```

`simulate` checks no signatures, so it works before the wallet signs. It still needs a funded payer.
A pool simulation fails until its config exists on-chain.

Curve helpers: `buildCurve`, `buildCurveWithMarketCap`, `buildCurveWithTwoSegments`,
`buildCurveWithMidPrice`, `buildCurveWithLiquidityWeights` (16 weights),
`buildCurveWithCustomSqrtPrices`. A worked example is in `tap-raid.md`.

**`leftover: 0` can fail.** Some curves throw `leftover is too small to cover the migration base
rounding`. Give a small leftover instead of changing the curve.

## 2. Quote and swap

```ts
import BN from "bn.js";
import { Connection, PublicKey } from "@solana/web3.js";
import {
  DynamicBondingCurveClient,
  SwapMode,
  getCurrentPoint,
  getSwapQuoteTransferFees,
} from "@meteora-ag/dynamic-bonding-curve-sdk";

type SwapRequest = {
  owner: PublicKey;
  pool: PublicKey;
  amountIn: BN;
  isSell: boolean;
  slippageBps: number;
};

export async function buildSwap(connection: Connection, request: SwapRequest) {
  const { owner, pool, amountIn, isSell, slippageBps } = request;
  const client = new DynamicBondingCurveClient(connection, "confirmed");
  const virtualPool = await client.state.getPool(pool);
  if (!virtualPool) throw new Error("Pool not found on this network");
  if (virtualPool.poolState.isMigrated) throw new Error("Pool has moved to DAMM v2");
  const config = await client.state.getPoolConfig(virtualPool.poolState.config);
  if (!config) throw new Error("Pool config not found");

  const swapMode = SwapMode.PartialFill;
  const quote = client.pool.swapQuote2({
    virtualPool,
    config,
    swapBaseForQuote: isSell,
    hasReferral: false,
    eligibleForFirstSwapWithMinFee: false,
    currentPoint: await getCurrentPoint(connection, config.activationType),
    slippageBps,
    swapMode,
    amountIn,
    ...(await getSwapQuoteTransferFees(connection, config)),
  });
  if (!quote.minimumAmountOut) throw new Error("Quote has no minimum");

  const transaction = await client.pool.swap2({
    owner,
    pool,
    swapBaseForQuote: isSell,
    referralTokenAccount: null,
    swapMode,
    amountIn,
    minimumAmountOut: quote.minimumAmountOut,
  });
  return { transaction, quote };
}
```

- **`PartialFill` for the last buy.** `ExactIn` with more than the curve can take throws
  `Liquidity in bonding curve is insufficient`. `PartialFill` spends what fits and reports
  `amountLeft`. The oversized buy was checked offline only; it still needs a devnet run.
- `getQuoteFromInputAmount` is for previews before a pool exists. In 2.0.0 it returned the same
  amount for every `currentPoint` tried, so it does not show the fee falling over time.
- When reading past transactions, pass `maxSupportedTransactionVersion: 1`. Devnet already returns
  version 1 transactions, and lower values make the RPC call fail.
- Pools with a transfer hook need `swap2WithTransferHook`.

## 3. Progress and graduation

```ts
import { Connection, Keypair, PublicKey, Transaction } from "@solana/web3.js";
import {
  DAMM_V2_MIGRATION_FEE_ADDRESS,
  DynamicBondingCurveClient,
  MigrationOption,
  deriveDammV2PoolAddress,
} from "@meteora-ag/dynamic-bonding-curve-sdk";

export async function readProgress(connection: Connection, pool: PublicKey) {
  const client = new DynamicBondingCurveClient(connection, "confirmed");
  const virtualPool = await client.state.getPool(pool);
  if (!virtualPool) return null;
  const { poolState } = virtualPool;
  const config = await client.state.getPoolConfig(poolState.config);
  if (!config) return null;

  const dammConfig = DAMM_V2_MIGRATION_FEE_ADDRESS[config.migrationFeeOption];
  const isMigrated = Boolean(poolState.isMigrated);
  return {
    raised: poolState.quoteReserve,
    target: config.migrationQuoteThreshold,
    progress: await client.state.getPoolQuoteTokenCurveProgress(pool),
    isReady: !isMigrated && poolState.quoteReserve.gte(config.migrationQuoteThreshold),
    isMigrated,
    dammConfig,
    dammPool:
      config.migrationOption === MigrationOption.MET_DAMM_V2
        ? deriveDammV2PoolAddress(dammConfig, poolState.baseMint, config.quoteMint)
        : null,
  };
}

type Migration = { transaction: Transaction; signers: Keypair[] };

export async function buildMigration(
  connection: Connection,
  payer: PublicKey,
  pool: PublicKey,
): Promise<Migration> {
  const status = await readProgress(connection, pool);
  if (!status?.isReady) throw new Error("Pool is not ready to migrate");
  const client = new DynamicBondingCurveClient(connection, "confirmed");
  const migration = await client.migration.migrateToDammV2({
    payer,
    pool,
    dammConfig: status.dammConfig,
  });
  return {
    transaction: migration.transaction,
    signers: [migration.firstPositionNftKeypair, migration.secondPositionNftKeypair],
  };
}
```

- The first argument of `deriveDammV2PoolAddress` is the **DAMM v2 fee config** picked by
  `migrationFeeOption`, not the DBC config.
- With locked vesting on the config, run `client.migration.createLocker` before migrating.
- `quoteReserve` and `migrationQuoteThreshold` are quote base units. Divide by the quote decimals
  before showing them.
- Treat `isMigrated` as the switch from DBC to DAMM v2. Between `isReady` and `isMigrated` the curve
  is complete and swaps fail with `PoolIsCompleted`. Show a waiting state.

### Who migrates

| Network | Keeper | Otherwise |
|---|---|---|
| Mainnet | Meteora's keeper, when the threshold meets the minimum for the quote token: 10 SOL, 750 USDC, others in the docs | <https://migrator.meteora.ag>, studio, or the SDK |
| Devnet | None | The same three |

Anyone can pay for a migration.

## 4. After migration

`client.migration.withdrawLeftover({ payer, pool })`, `client.partner.partnerWithdrawSurplus`,
`client.partner.partnerWithdrawMigrationFee`, `client.creator.creatorWithdrawSurplus`,
`client.creator.creatorWithdrawMigrationFee`. Read their parameters in the installed types first.

Continue with `damm-v2-integration.md`.
