# Tap Raid integration

Facts and decisions for this repository. The PRD is in `PRD/` on the owner's machine and is not in
git. If this file and the PRD disagree, ask.

## Where code goes

| Layer | Path | Meteora work |
|---|---|---|
| Domain | `apps/web/src/domain` | Curve maths and raid rules. No SDK, no I/O |
| Application | `apps/web/src/application` | Ports such as a raid gateway, and use cases |
| Infrastructure | `apps/web/src/infrastructure` | **The only place that imports a Meteora or Solana package** |
| Presentation | `apps/web/src/app` | Network tabs, wallet button, signing |

Follow `AGENTS.md`: no comments in code, tests for new rules, flat Christmas design, small commits
without AI attribution. Read the Next.js docs in `node_modules/next/dist/docs` before writing routes.

`domain/curve.ts` stays. It is synchronous and drives 60 frames a second. It was compared with the
SDK on 2026-12-27:

| Check | SDK 2.0.0 | `domain/curve.ts` |
|---|---|---|
| Raise target, main boss | 84,383 RAID | 84,400 RAID |
| First 100 RAID at a 20% fee | 2.654483M tokens | 2.654486M tokens |

Keep a test that compares both.

On a live pool, send the number shown on the box as `minimumAmountOut`: it is the promise made to the
player. Take a fresh SDK quote first, and send nothing when the quote is below that number. The safety
cut is 1% for the main boss and 6% for the mini boss.

## Curve

```ts
import {
  ActivationType,
  BaseFeeMode,
  CollectFeeMode,
  MigrationFeeOption,
  MigrationOption,
  TokenAuthorityOption,
  TokenType,
  buildCurveWithLiquidityWeights,
} from "@meteora-ag/dynamic-bonding-curve-sdk";

type RaidSize = { startValue: number; finishValue: number; quoteDecimals: number };

export const mainBoss: RaidSize = { startValue: 30_000, finishValue: 300_000, quoteDecimals: 6 };
export const miniBoss: RaidSize = { startValue: 3_000, finishValue: 30_000, quoteDecimals: 6 };

export const raidCurve = ({ startValue, finishValue, quoteDecimals }: RaidSize) =>
  buildCurveWithLiquidityWeights({
    token: {
      tokenType: TokenType.SPLToken,
      tokenBaseDecimal: 6,
      tokenQuoteDecimal: quoteDecimals,
      tokenAuthorityOption: TokenAuthorityOption.Immutable,
      totalTokenSupply: 1_000_000_000,
      leftover: 1_000,
    },
    fee: {
      baseFeeParams: {
        baseFeeMode: BaseFeeMode.FeeSchedulerExponential,
        feeSchedulerParam: {
          startingFeeBps: 2000,
          endingFeeBps: 100,
          numberOfPeriod: 36,
          totalDuration: 180,
        },
      },
      dynamicFeeEnabled: false,
      collectFeeMode: CollectFeeMode.QuoteToken,
      creatorTradingFeePercentage: 50,
      poolCreationFee: 0,
      enableFirstSwapWithMinFee: false,
    },
    migration: {
      migrationOption: MigrationOption.MET_DAMM_V2,
      migrationFeeOption: MigrationFeeOption.FixedBps200,
      migrationFee: { feePercentage: 0, creatorFeePercentage: 0 },
    },
    liquidityDistribution: {
      partnerLiquidityPercentage: 0,
      creatorLiquidityPercentage: 0,
      partnerPermanentLockedLiquidityPercentage: 50,
      creatorPermanentLockedLiquidityPercentage: 50,
    },
    lockedVesting: {
      totalLockedVestingAmount: 0,
      numberOfVestingPeriod: 0,
      cliffUnlockAmount: 0,
      totalVestingDuration: 0,
      cliffDurationFromMigrationTime: 0,
    },
    activationType: ActivationType.Timestamp,
    initialMarketCap: startValue,
    migrationMarketCap: finishValue,
    liquidityWeights: [1, 1, 1, 4, 1, 1, 1, 4, 1, 1, 1, 4, 1, 1, 1, 8],
  });
```

| Setting | Reason |
|---|---|
| `leftover: 1_000` | 0 throws for both sizes. The mini boss also fails at 1. 0.0001% of supply |
| `dynamicFeeEnabled: false` | A box shows a guaranteed minimum. A fee that moves with volatility would break it. The official template turns it on |
| 36 periods in 180 seconds | One board column is one fee step |
| Liquidity 100% permanently locked | PRD decision. Nobody can withdraw it |

Raise target: main boss 84,383, mini boss 8,438, in RAID.

**RAID is the quote token.** Players buy RAID with SOL or USDC first, and every tap pays in RAID. Any
plain SPL token can be a DBC quote mint. The keeper's minimums are listed for known quote tokens
only, so plan to migrate every raid by hand.

## Devnet and mainnet

The app has two tabs, Devnet and Mainnet. A tab changes everything together: RPC, config key, quote
mint, explorer links, labels and stored data.

```ts
import { Connection } from "@solana/web3.js";

export const networks = {
  devnet: {
    genesis: "EtWTRABZaYq6iMfeYKouRu166VU2xqa1wcaWoxPkrZBG",
    explorer: (path: string) => `https://solscan.io/${path}?cluster=devnet`,
  },
  mainnet: {
    genesis: "5eykt4UsFv8P8NJdTREpY1vzqKqZKvdpKuc147dw2N9d",
    explorer: (path: string) => `https://solscan.io/${path}`,
  },
} as const;

export type NetworkName = keyof typeof networks;

export async function assertNetwork(connection: Connection, network: NetworkName) {
  const genesis = await connection.getGenesisHash();
  if (genesis !== networks[network].genesis) {
    throw new Error(`The RPC is not on ${network}`);
  }
}
```

Rules for the tabs:

- Devnet opens first, on every visit. Never remember mainnet as the default.
- Call `assertNetwork` on the server before building any transaction.
- Each network has its own environment variables, for example `DEVNET_RPC_URL` and
  `MAINNET_RPC_URL`. A missing value turns that tab off. It never falls back to the other network.
- Keep wallets' taps, traps, follows and balances separate per network.
- The program IDs are the same on both networks, so an address alone does not tell you the network.
- Label it at all times: "DEVNET: test money" or "MAINNET: real money". Never reuse the
  "SIMULATION" label for a chain, and never show simulated raiders as real traders.
- Copying another raider, automatic traps and preset amounts stay off on mainnet until the owner
  decides on limits. A trap is a purchase without a fresh click.
- Mainnet needs the owner's written go-ahead first. The PRD lists mainnet as out of scope and asks
  for legal advice before it.

## Mapping the game to the chain

| Game | Chain |
|---|---|
| Boss health | `1 - quoteReserve / migrationQuoteThreshold` |
| Row | Position of the pool's square root price between the curve points |
| Shield fee | Fee scheduler at `getCurrentPoint` |
| Strike | `swap2` with `PartialFill` and the box minimum |
| Trap | Held in the open page. Send only when row and column both match, after a fresh read |
| Sell all | `swap2` with `swapBaseForQuote: true` for the full balance |
| Boss down | `isReady`, then `isMigrated` |
| Finished coin | DAMM v2 pool from `readProgress` |

The raid clock starts when the pool is created. There is no delayed start, so create the pool when the
players are ready. One config serves every raid of the same size; each raid needs a new pool.

The chain does not know about columns. A late tap at a lower price would still succeed, so check the
row and the time before sending.

Read pools on the server and share the result. Public RPCs limit requests per address, so browsers
must not each poll them.

## What exists

| Part | File |
|---|---|
| Launch steps, dry run by default | `apps/web/scripts/devnet.ts` |
| Configs for RAID and raids | `infrastructure/meteora/play-token-config.ts`, `raid-config.ts` |
| Pool, clock, names and swap history | `infrastructure/meteora/chain-reader.ts` |
| Building, sealing and sending orders | `infrastructure/meteora/devnet-raids.ts`, `sealed-orders.ts` |
| Rules for one tap | `domain/live-tap.ts` |
| Login with Wallet Standard or the quick wallet | `infrastructure/browser-accounts.ts` |

Lessons from the full run on a local copy of the programs, 2026-12-27:

- A tap that ends at a row edge leaves about 0.000001 RAID in the row. `snapToRow` treats that as the
  next row; without it every later tap was refused and the raid stopped.
- The final tap must offer its whole amount with `PartialFill`, or dust keeps the boss alive.
- Two equal taps on one blockhash are the same transaction. A random priority price keeps them apart.
- Swaps are read from `evtSwap2` inside the inner instructions, with the first 8 bytes removed.

## Open items, ask the owner

1. Final name and ticker of the play token. RAID is a working name.
2. How RAID itself launches on mainnet: supply, price and pool.
3. `feeClaimer`, `leftoverReceiver`, and the 50/50 fee and liquidity split, which is a placeholder.
4. `migrationFeeOption`: 2% is the official default, not a project decision.
5. Wallet: Privy is planned. Its fit with web3.js v1 is not verified.
6. What happens to the simulation once the two tabs exist.
7. Metadata hosting for token pictures.
