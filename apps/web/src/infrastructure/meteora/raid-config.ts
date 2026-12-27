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
import { COLUMN_SECONDS, FEE_COLUMNS, ROW_WEIGHTS } from "../../domain/curve.ts";
import type { BossSize } from "../../domain/curve.ts";
import type { Unit } from "../../domain/money.ts";

export const TOKEN_DECIMALS = 6;
export const QUOTE_DECIMALS: Record<Unit, number> = { USD: 6, SOL: 9 };
const SUPPLY = 1_000_000_000;
const SMALLEST_LEFTOVER = 1_000;

export const raidConfig = ({ startValue, endValue, stakes }: BossSize) =>
  buildCurveWithLiquidityWeights({
    token: {
      tokenType: TokenType.SPLToken,
      tokenBaseDecimal: TOKEN_DECIMALS,
      tokenQuoteDecimal: QUOTE_DECIMALS[stakes.unit],
      tokenAuthorityOption: TokenAuthorityOption.Immutable,
      totalTokenSupply: SUPPLY,
      leftover: SMALLEST_LEFTOVER,
    },
    fee: {
      baseFeeParams: {
        baseFeeMode: BaseFeeMode.FeeSchedulerExponential,
        feeSchedulerParam: {
          startingFeeBps: 2000,
          endingFeeBps: 100,
          numberOfPeriod: FEE_COLUMNS,
          totalDuration: FEE_COLUMNS * COLUMN_SECONDS,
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
    migrationMarketCap: endValue,
    liquidityWeights: ROW_WEIGHTS,
  });
