# What Meteora does here

Meteora holds the pool and enforces the price, the fee and the finish. Tap Raid is the game on top.

## Dynamic Bonding Curve

Every coin is a pool of Meteora's [Dynamic Bonding Curve](https://docs.meteora.ag/core-products/dbc/what-is-dbc) program, or DBC. A bonding curve is a pool that sells a new token along a fixed price path. Nobody has to put in money first.

| In the game | In the program |
| --- | --- |
| 16 price rows | 16 liquidity segments |
| Ice armour | Segments with 4 or 8 times the liquidity |
| Melting launch fee | Fee scheduler, exponential mode |
| Boss health | Quote reserve against the migration threshold |
| Boss falls | Curve complete, pool migrates |

## One config for all raids

The rules sit in a single on-chain config account, and every raid points to it. When you launch a coin, you get a new pool with these exact rules. Neither the creator nor Tap Raid can change them for a running raid.

## What the program guarantees

- The price follows the curve, for every trade and every trader.
- The fee follows the schedule, whoever sends the trade.
- The SOL in the pool can only leave through a sale or the move to DAMM v2.
- A trade that returns less than its minimum fails as a whole.

## What Tap Raid adds

The board, traps, auto sells, rankings and replays. They read the pool from Solana and build normal swaps. You could trade the same pool with any other tool that supports DBC on devnet.

## Read more

- [The move to DAMM v2](/docs/damm-v2)
- [How a tap reaches Solana](/docs/signing)
- [Meteora's DBC docs](https://docs.meteora.ag/core-products/dbc/what-is-dbc)
