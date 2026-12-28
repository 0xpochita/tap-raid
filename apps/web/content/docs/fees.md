# Where the fees go

Each trade on the curve pays the launch fee in SOL. The program splits it at once.

## The split

| Who | Share of the fee |
| --- | --- |
| Meteora protocol | 20% |
| Coin creator | 40% |
| Tap Raid | 40% |

Example: somebody buys with 0.01 SOL while the fee is 20%. The fee is 0.002 SOL. Meteora gets 0.0004, the creator 0.0008 and Tap Raid 0.0008 SOL.

The shares come from [Meteora's fee rules](https://docs.meteora.ag/core-products/dbc/fees/overview) and the raid config. All of it is devnet SOL without value.

## If you launched a coin

Your share collects in the pool under the wallet that launched it. The site has no claim button yet, so you need a tool that works with DBC pools.

> A [Quick play](/docs/wallets) wallet only works inside Tap Raid. Launch with your own wallet if you want to claim the fees later.

## Other costs

- **Solana network fee:** a tiny amount per transaction.
- **Token account:** the first buy of a coin leaves a small deposit in your wallet's new account for that coin.
- **Launching:** about 0.02 SOL for the new accounts, paid to Solana.
- **After the raid:** the DAMM v2 pool takes 2% per trade.
