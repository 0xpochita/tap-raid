# Program map

From the program source and the IDLs. Error numbers come from the DBC IDL 0.2.2 and the cp-amm IDL
0.2.6. Check `sources.md` for commits.

## Addresses

Same on mainnet and devnet. Both programs were read as executable on both networks on 2026-12-27.

| Name | Address |
|---|---|
| DBC program | `dbcij3LWUppWqq96dh6gJWwBifmcGfLSB5D4DuSMaqN` |
| DBC pool authority | `FhVo3mqL8PW5pH5U2CN4XE33DokiyZnUwuGpH2hmHLuM` |
| DAMM v2 program | `cpamdpZCGKUy5JxQXB4dcpGPiikHawvSWAd6mEn1sGG` |
| DAMM v2 pool authority | `HLnpSz9h2S4hiLQ43rnSD9XkcUThA7B8hQMKmDaiTLcC` |

DAMM v2 fee configs for migration: use the SDK constant `DAMM_V2_MIGRATION_FEE_ADDRESS`, index 0 to 6.
All seven exist on both networks.

## DBC instructions

| Group | Instructions |
|---|---|
| Partner | `create_config2`, `create_config2_with_transfer_hook`, `create_partner_metadata`, `claim_trading_fee`, `claim_trading_fee2`, `claim_partner_pool_creation_fee`, `partner_withdraw_surplus` |
| Creator | `initialize_virtual_pool_with_spl_token`, `initialize_virtual_pool_with_token2022`, `initialize_virtual_pool_with_token2022_transfer_hook`, `create_virtual_pool_metadata`, `claim_creator_trading_fee`, `claim_creator_trading_fee2`, `creator_withdraw_surplus`, `transfer_pool_creator` |
| Both | `withdraw_migration_fee` |
| Trader | `swap`, `swap2`, `swap2_with_transfer_hook` |
| Anyone | `create_locker`, `migration_damm_v2`, `withdraw_leftover` |

Do not build on these: `create_config` and `create_config_with_transfer_hook` have newer versions, and
the `migration_meteora_damm_*` and `migrate_meteora_damm*` family belongs to DAMM v1.

`create_config2_with_transfer_hook` is in the program source under "Unreleased". Whether it is
deployed is not verified.

## DBC accounts

| Account | Holds |
|---|---|
| `PoolConfig` | Curve, fees, migration and liquidity rules. A plain keypair account, not a PDA |
| `VirtualPool` | Reserves, price, fees, `is_migrated`. The SDK nests fields under `poolState` |
| `ConfigWithTransferHook`, `TransferHookPool` | The same for transfer-hook launches |
| `PartnerMetadata`, `VirtualPoolMetadata` | Name, website, logo |

## DAMM v2 instructions and accounts

| Group | Instructions |
|---|---|
| Pools | `initialize_pool`, `initialize_pool_with_dynamic_config`, `initialize_customizable_pool` |
| Positions | `create_position`, `add_liquidity`, `remove_liquidity`, `remove_all_liquidity`, `close_position`, `split_position`, `split_position2` |
| Trader | `swap`, `swap2` |
| Fees and rewards | `claim_position_fee`, `claim_reward`, `initialize_reward`, `fund_reward` |
| Locks | `lock_position`, `lock_inner_position`, `permanent_lock_position`, `refresh_vesting` |

Accounts: `Config`, `Pool`, `Position`, `Vesting`, `TokenBadge`, `Operator`.

## PDAs

Use the SDK helpers instead of writing seeds by hand.

| Address | Seeds | Helper |
|---|---|---|
| DBC pool | `"pool"`, config, larger mint, smaller mint | `deriveDbcPoolAddress(quoteMint, baseMint, config)` |
| DBC vault | `"token_vault"`, mint, pool | `deriveDbcTokenVaultAddress(pool, mint)` |
| DBC authority | `"pool_authority"` | `deriveDbcPoolAuthority()` |
| DAMM v2 pool from a config | `"pool"`, DAMM v2 config, larger mint, smaller mint | `deriveDammV2PoolAddress(dammConfig, mint, mint)` |
| DAMM v2 position | `"position"`, position NFT mint | `derivePositionAddress(positionNft)` |
| DAMM v2 custom pool | prefix `"cpool"` | `deriveCustomizablePoolAddress` |

Mints are compared as bytes, so either order works in the pool helpers.

## Errors worth knowing

The two programs reuse numbers. Check which program failed before you look up a code.

### DBC

| Code | Name | Likely cause |
|---|---|---|
| 6002 | `ExceededSlippage` | Price moved. Quote again. Never lower the minimum on your own |
| 6005 | `AmountIsZero` | Amount rounded to zero, or wrong decimals |
| 6008 | `InvalidQuoteMint` | Unsupported quote mint, often Token-2022 without a badge |
| 6012 | `NotEnoughLiquidity` | Buy is larger than the curve. Use `PartialFill` |
| 6013 | `PoolIsCompleted` | Threshold reached. Migrate, then trade on DAMM v2 |
| 6014 | `PoolIsIncompleted` | Migration or withdrawal before the threshold |
| 6021 | `InvalidCurve` | Curve points or supply do not add up |
| 6024 | `InvalidConfigAccount` | Wrong config, often from the other network |
| 6028 | `UnsupportNativeMintToken2022` | Token-2022 wrapped SOL is rejected |
| 6033 | `InsufficientLiquidity` | Swap crosses the end of the curve |
| 6035 | `InvalidCreatorTradingFeePercentage` | Must be 0 to 100 |
| 6049 | `InvalidMinBaseFee` | Below 25 bps |
| 6055 | `InvalidMigrationLockedLiquidity` | Less than 10% locked one day after migration |
| 6078 | `DeprecatedBaseFeeMode` | Rate limiter on a new config |
| 6082 | `DeprecatedMigrationOption` | DAMM v1 on a new config |

### DAMM v2

| Code | Name | Likely cause |
|---|---|---|
| 6002 | `ExceededSlippage` | Price moved. Quote again |
| 6003 | `PoolDisabled` | Pool is off or not active yet |
| 6006 | `AmountIsZero` | Amount rounded to zero |
| 6015 | `PriceRangeViolation` | Swap leaves the pool's price range |
| 6023 | `InsufficientLiquidity` | Trade too large, or removing locked liquidity |
| 6039 | `PositionIsNotEmpty` | Remove liquidity and claim before closing |
| 6045 | `UnsupportPositionHasVestingLock` | Position has a vesting lock |
| 6071 | `DeprecatedBaseFeeMode` | Rate limiter on a new pool |
| 6074 | `DeprecatedEndpoint` | Old instruction. Update the SDK |

The names are from the IDLs. The likely causes are our reading of them. Confirm with the program logs.
