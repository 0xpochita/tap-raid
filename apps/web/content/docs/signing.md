# How a tap reaches Solana

Your key never leaves your device. The server prepares a trade, you sign it, and Solana decides.

## Step by step

1. **You tap.** Your browser sends the box, the amount and your public address.
2. **The server checks the pool.** It reads the price from Solana. If the box is no longer possible, it says so and nothing happens.
3. **It builds a transaction.** The trade carries the minimum number of coins you must receive.
4. **It adds a seal.** The seal proves later that nobody changed the transaction.
5. **You sign.** Quick play signs inside your browser. Your own wallet shows the transaction and asks you.
6. **The server sends it.** It passes the transaction on only if the seal and your signature both match.
7. **Solana confirms it.** The board shows the hit after the network has confirmed it, and links to the transaction.

## Why it is built like this

- **We cannot trade for you.** Without your signature there is no transaction.
- **Nobody can swap the content.** A changed transaction breaks the seal and is refused.
- **You cannot get less than agreed.** If the price moved too far, the whole trade fails on chain and your SOL stays with you.

## Everything on the board comes from the chain

Coins, trades, raiders and records are read from Solana devnet. There is no database with scores and there are no bots or made-up trades. If devnet does not answer, the site says so instead of showing old or invented numbers.

One number comes from elsewhere: the SOL price in dollars, from Jupiter. If it is missing, market caps are shown in SOL.
