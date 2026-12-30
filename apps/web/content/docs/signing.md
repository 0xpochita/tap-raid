# How a tap reaches Solana

Your key never leaves your device. The server prepares a trade, you sign it, and Solana decides.

The first three steps are the same on both networks. After that, mainnet goes a shorter way.

## Step by step

1. **You tap.** Your browser sends the box, the amount and your public address.
2. **The server checks the pool.** It reads the price from Solana. If the box is no longer possible, it says so and nothing happens.
3. **It builds a transaction.** The trade carries the minimum number of coins you must receive.
4. **It adds a seal** (demo). The seal proves later that nobody changed the transaction.
5. **You sign** (demo). Quick play signs inside your browser. Your own wallet shows the transaction and asks you.
6. **The server sends it** (demo). It passes the transaction on only if the seal and your signature both match.
7. **Solana confirms it.** The board shows the hit after the network has confirmed it, and links to the transaction.

## On mainnet

1. **The server tests the trade** without sending it. If it would fail, your wallet is not asked.
2. **Your wallet shows it and asks you.**
3. **Your wallet signs and sends it.** The server never receives the signed trade, only its public signature, to look up the result.

The server has no key and no wallet on mainnet.

## Why it is built like this

- **We cannot trade for you.** Without your signature there is no transaction.
- **Nobody can swap the content.** In the demo a changed transaction breaks the seal and is refused. On mainnet your wallet shows what the trade does before you approve it.
- **You cannot get less than agreed.** If the price moved too far, the whole trade fails on chain and your SOL stays with you.

## Everything on the board comes from the chain

Coins, trades, raiders and records are read from Solana. There is no database with scores and there are no bots or made-up trades. If Solana does not answer, the site says so instead of showing old or invented numbers.

One number comes from elsewhere: the SOL price in dollars, from Jupiter. If it is missing, market caps are shown in SOL.
