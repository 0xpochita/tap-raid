import type { PoolConfig } from "@meteora-ag/dynamic-bonding-curve-sdk";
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
import { COLUMN_SECONDS, FEE_COLUMNS, ROW_WEIGHTS, miniBoss } from "../../domain/curve.ts";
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

const curveOf = ({ sqrtStartPrice, curve }: Pick<PoolConfig, "sqrtStartPrice" | "curve">) =>
  [sqrtStartPrice, ...curve.flatMap(({ sqrtPrice, liquidity }) => [sqrtPrice, liquidity])]
    .map(String)
    .filter((number) => number !== "0")
    .join();

export function compareWithRules(config: PoolConfig) {
  const expected = raidConfig(miniBoss);
  const { baseFee } = config.poolFees;
  const wanted = expected.poolFees.baseFee;
  const lockedShare =
    config.partnerPermanentLockedLiquidityPercentage +
    config.creatorPermanentLockedLiquidityPercentage;
  return {
    hasCurve: curveOf(config) === curveOf(expected),
    hasFee:
      baseFee.cliffFeeNumerator.eq(wanted.cliffFeeNumerator) &&
      baseFee.firstFactor === wanted.firstFactor &&
      baseFee.secondFactor.eq(wanted.secondFactor) &&
      baseFee.thirdFactor.eq(wanted.thirdFactor) &&
      baseFee.baseFeeMode === wanted.baseFeeMode,
    hasTarget: config.migrationQuoteThreshold.eq(expected.migrationQuoteThreshold),
    hasLock: lockedShare === 100,
  };
}

export const followsRules = (config: PoolConfig) =>
  Object.values(compareWithRules(config)).every(Boolean);
