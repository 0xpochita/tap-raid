<p align="center">
  <a href="https://tap-raid.vercel.app"><img src="apps/web/public/logo.svg" alt="Tap Raid" width="320" /></a>
</p>

<h1 align="center">Every coin is a boss fight</h1>

<p align="center">
  A token launch you play together, on Meteora's Dynamic Bonding Curve. Tap a box to buy, bring Krampus down, and the coin graduates.
</p>

<p align="center">
  <img src="apps/web/public/mascots/santa.webp" alt="" width="44" />
  <img src="apps/web/public/coins/gift.webp" alt="" width="44" />
  <img src="apps/web/public/coins/elf.webp" alt="" width="44" />
  <img src="apps/web/public/coins/deer.webp" alt="" width="44" />
  <img src="apps/web/public/coins/cane.webp" alt="" width="44" />
  <img src="apps/web/public/coins/sleigh.webp" alt="" width="44" />
  <img src="apps/web/public/mascots/krampus-taunting.webp" alt="" width="44" />
</p>

<p align="center">
  <a href="https://tap-raid.vercel.app"><img src="https://img.shields.io/badge/Live_Demo-Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white" alt="Live demo on Vercel" /></a>
  <a href="https://youtu.be/hBSmVLia09c"><img src="https://img.shields.io/badge/Demo_Video-YouTube-FF0000?style=for-the-badge&logo=youtube&logoColor=white" alt="Demo video on YouTube" /></a>
  <a href="https://tap-raid.vercel.app/docs"><img src="https://img.shields.io/badge/Docs-34_pages-D42426?style=for-the-badge&logo=readthedocs&logoColor=white" alt="Docs with 34 pages" /></a>
  <a href="https://solscan.io/account/4ehs3Hv7w7NJgQRt9LLTD8c5hZiUz86AiPpmEd3HfpkQ?cluster=devnet"><img src="https://img.shields.io/badge/Solana-Devnet-9945FF?style=for-the-badge&logo=solana&logoColor=white" alt="Solana devnet" /></a>
  <a href="https://docs.meteora.ag/core-products/dbc/what-is-dbc"><img src="https://img.shields.io/badge/Meteora-DBC_+_DAMM_v2-F54B00?style=for-the-badge" alt="Meteora DBC and DAMM v2" /></a>
  <img src="https://img.shields.io/badge/Next.js-16-000000?style=for-the-badge&logo=nextdotjs&logoColor=white" alt="Next.js 16" />
</p>

<p align="center">
  <a href="#see-it-in-action">See it</a> ·
  <a href="#for-judges-where-to-look">For judges</a> ·
  <a href="#architecture">Architecture</a> ·
  <a href="#evidence">Evidence</a> ·
  <a href="#setup">Setup</a> ·
  <a href="https://tap-raid.vercel.app/docs">Docs</a>
</p>

---

Tap Raid turns a token launch into a boss fight. Krampus stole the presents and hides behind a new coin. The coin is a real pool on Meteora's **Dynamic Bonding Curve (DBC)** on Solana devnet, and the boss's health is what the launch still has to raise. Raiders play on a board where rows are the price and columns are time. Every buy hurts him, every sale heals him.

When the crowd has raised everything, he falls. The coin then moves to a **DAMM v2** pool on its own, with its liquidity locked for good.

> **The game draws the curve. The chain decides.**
>
> - **A miss costs nothing** → a trap buys only if the price touches your box in time. If not, your SOL never left your wallet.
> - **Being first costs more** → the launch fee starts at 20% and melts to 1% in 3 minutes, so a sniper pays 20 times the fee of somebody who waits.

**Live demo: <https://tap-raid.vercel.app>** (press **Login**, choose **Quick play**, and get free test SOL inside a raid).

Everything here is **devnet only** and not audited. The pools, coins and trades are real transactions, but devnet SOL has no value. Every wallet in the evidence below belongs to the team.

---

## See it in action

<p align="center">
  <a href="https://youtu.be/hBSmVLia09c"><img src=".github/readme/video.webp" alt="Watch the two minute demo video on YouTube" width="100%" /></a>
</p>

<table>
<tr>
<td width="50%" valign="middle">

### Launch a coin, start a raid

Name it, pick a face, and Krampus comes for it at once. One transaction creates the coin, its DBC pool and, if you like, an opening buy of the first 3 rows.

[Launch a coin](https://tap-raid.vercel.app/launch) · [Docs](https://tap-raid.vercel.app/docs/launch)

</td>
<td width="50%">
  <a href="https://tap-raid.vercel.app/launch"><img src=".github/readme/launch.gif" alt="Filling in the launch form for Jolly Elf and landing in its raid" width="100%" /></a>
</td>
</tr>
<tr>
<td width="50%" valign="middle">

### Strike to buy now

Pick an amount and press Strike. You buy at the price of this moment and throw a snowball at Krampus. The gift tag shows your coins once devnet has confirmed the trade.

[Join a raid](https://tap-raid.vercel.app) · [Docs](https://tap-raid.vercel.app/docs/strike)

</td>
<td width="50%">
  <a href="https://tap-raid.vercel.app"><img src=".github/readme/strike.gif" alt="Choosing 0.01 SOL and striking twice while Santa climbs through the rows" width="100%" /></a>
</td>
</tr>
<tr>
<td width="50%" valign="middle">

### Set a trap for later

Tap a box ahead of Santa: higher, level or lower. If he touches it, you buy there. If he does not, you spend nothing. Tap it again to cancel.

[How traps work](https://tap-raid.vercel.app/docs/traps) · [How It Works](#how-it-works)

</td>
<td width="50%">
  <a href="https://tap-raid.vercel.app/docs/traps"><img src=".github/readme/trap.gif" alt="Setting a trap of 0.002 SOL, which opens like a present when Santa touches it" width="100%" /></a>
</td>
</tr>
<tr>
<td width="50%" valign="middle">

### Sell by itself, at your target

Every row shows your profit or loss in percent. Pick one, and all your coins are sold when Santa gets there. Rivals can sell first, so it is raider against raider.

[Auto sell](https://tap-raid.vercel.app/docs/auto-sell) · [Ranking](https://tap-raid.vercel.app/docs/ranking)

</td>
<td width="50%">
  <a href="https://tap-raid.vercel.app/docs/auto-sell"><img src=".github/readme/auto-sell.gif" alt="Choosing a row for an auto sell, which goes through with a profit of 0.0061 SOL" width="100%" /></a>
</td>
</tr>
<tr>
<td width="50%" valign="middle">

### Bring the boss down together

In the last three rows Krampus comes out and waits at the finish line. When 0.2532 SOL is in the pool he falls, and the coin moves to DAMM v2 within seconds.

[When the boss falls](https://tap-raid.vercel.app/docs/boss-falls) · [Evidence](#evidence)

</td>
<td width="50%">
  <a href="https://tap-raid.vercel.app/docs/boss-falls"><img src=".github/readme/boss.gif" alt="Krampus at the finish line, his fall and the card that sums up the raid" width="100%" /></a>
</td>
</tr>
<tr>
<td width="50%" valign="middle">

### Watch it again, from the chain

Every won raid keeps a page with a ranking by profit in percent, the winning boxes and a replay. All of it is rebuilt from the trades on Solana.

[See this raid](https://tap-raid.vercel.app/raids/4ehs3Hv7w7NJgQRt9LLTD8c5hZiUz86AiPpmEd3HfpkQ) · [Raiders](https://tap-raid.vercel.app/raiders)

</td>
<td width="50%">
  <a href="https://tap-raid.vercel.app/raids/4ehs3Hv7w7NJgQRt9LLTD8c5hZiUz86AiPpmEd3HfpkQ"><img src=".github/readme/results.gif" alt="The result page of a won raid: ranking, winning boxes and the replay at 8 times speed" width="100%" /></a>
</td>
</tr>
</table>

---

## For judges: where to look

| Question | Where to see it |
| --- | --- |
| Does it work? | [Live demo](https://tap-raid.vercel.app), the [two minute video](https://youtu.be/hBSmVLia09c), and one full raid of 31 transactions in [Evidence](#evidence). |
| Is Meteora at the heart of it? | The board **is** the DBC config: 16 rows are 16 curve segments, ice armour is extra liquidity, the shield is the fee scheduler, and the boss's health is the migration threshold. See [Meteora Integration](#meteora-integration). |
| What is new? | A tap grid for a token launch, where a miss costs nothing and the crowd shares one goal. The melting fee becomes a choice in the game, not a line in the small print. |
| Is it honest? | No mock data, no bots and no odds. Each multiple says "if the boss falls", and losses are shown as losses. See [What is real and what is not](#what-is-real-and-what-is-not). |
| Is the code sound? | 68 web tests. One of them compares our curve with the one the Meteora SDK builds. Lint rules keep the layers apart, and CI runs on every push. |
| Can a player understand it? | A guide inside the game and [34 pages of docs](https://tap-raid.vercel.app/docs) with real screens. Tests keep their numbers equal to the code. |

---

## What Makes Tap Raid Special

### Who This Is For

Meet Sari. She sees new coins every day and buys one now and then. She stares at a chart, a bot has bought before her, and ten minutes later the price is gone. She never knew what the launch still needed or who else was in it.

Meet Dimas, who runs a small community. He wants his coin to start as an event that people remember, not as a link in a chat.

Sari does not need another chart. She needs to see the goal, the price of rushing in, and the people around her. Dimas needs a launch with a beginning, a crowd and an end.

---

### The Problem

Launches today are hard to read and lonely to play:

- **They all look the same**: a candle chart, a buy button and a percentage.
- **Bots win the first second**: they buy at the bottom and sell to everyone who comes later.
- **The rules are hidden**: fee, curve and graduation decide the outcome, but few people ever see them.
- **You buy alone**: nothing shows who else is in, or what you are doing together.

**How might a token launch show its rules, make sniping expensive, and feel like something a crowd does together?**

---

### The Solution

Tap Raid turns each part of a DBC launch into something you can see and play:

**1. The board** ([`curve.ts`](apps/web/src/domain/curve.ts), [`draw-board.ts`](apps/web/src/app/raid/draw-board.ts)): Rows are 16 price segments, columns are 5 seconds each. A box shows what your SOL becomes there if the boss falls.

**2. Strike and trap** ([`live-raid-session.ts`](apps/web/src/application/live-raid-session.ts)): Strike buys now. A trap waits ahead of the price and buys only on touch. Both carry a minimum number of coins that the program enforces.

**3. The melting shield** ([`raid-config.ts`](apps/web/src/infrastructure/meteora/raid-config.ts)): DBC's fee scheduler starts at 20% and ends at 1% after 3 minutes, in 36 steps that match the columns.

**4. Ice armour**: Rows 4, 8 and 12 hold 4 times the liquidity of a normal row, and row 16 holds 8 times. They need the whole crowd.

**5. Raider against raider** ([`social.ts`](apps/web/src/application/social.ts)): Sales show up next to Santa with a face and the rows he drops, never the amount. The ranking uses profit in percent, so a small wallet can win.

**6. Graduation on its own** ([`devnet-raids.ts`](apps/web/src/infrastructure/meteora/devnet-raids.ts)): The server notices a won raid and moves it to DAMM v2. The liquidity is permanently locked.

---

## Two Layers, One Product

| | **The game** | **The chain** |
| --- | --- | --- |
| **What it does** | Draws the board, waits with your traps, ranks raiders | Holds the pool, sets the price, takes the fee |
| **Where it lives** | Browser and Next.js routes | Meteora DBC and DAMM v2 on Solana devnet |
| **Who can act** | Anyone may watch, a login is needed to tap | Only a wallet that signs |
| **Limits** | 0.001 to 0.05 SOL per tap, boxes 2 columns ahead | Fee schedule, minimum coins out, migration threshold |
| **When it fails** | It says so and keeps trying | The whole trade is refused and your SOL stays with you |
| **Story** | "Beat Krampus" | "Raise 0.2532 SOL and graduate" |

---

## Features

- **Playable bonding curve**: 16 price rows, 5 second columns, live market cap in dollars
- **Strike, trap and auto sell**: buy now, buy on touch, or sell everything at a chosen row
- **A miss costs nothing**: traps reserve no money on chain and can be cancelled with a tap
- **Anti-sniper fee**: 20% melting to 1% over 3 minutes, shown as the boss's shield
- **Clear money**: the sell button shows what a sale returns now, fees included, as Profit or Loss
- **Launch in one transaction**: coin, pool and an optional opening buy that everybody can see
- **Automatic graduation**: from DBC to DAMM v2, with all liquidity permanently locked
- **Results and replay**: ranking, winning boxes and a replay rebuilt from on-chain trades
- **Two ways to play**: a Quick play wallet without popups, or your own Solana wallet
- **Raider profiles**: hits, bosses down, titles and favourite rows, read from the chain
- **Docs for players**: 34 pages with search, clips and charts at [`/docs`](https://tap-raid.vercel.app/docs)

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Frontend | Next.js 16 (Cache Components, React Compiler), React 19, TypeScript, Tailwind CSS v4, Motion |
| Board | Canvas 2D, drawn at the frame rate of the screen |
| Launch pools | Meteora Dynamic Bonding Curve, `@meteora-ag/dynamic-bonding-curve-sdk` 2.0.0 |
| After the raid | Meteora DAMM v2, `@meteora-ag/cp-amm-sdk` 1.5.1 |
| Chain | Solana devnet, `@solana/web3.js` 1.98, `@solana/spl-token` |
| Wallets | Quick play key from WebCrypto (Ed25519, not exportable), Wallet Standard for Phantom, Solflare, Backpack and others |
| Prices | SOL in dollars from the Jupiter price API |
| Tooling | pnpm workspaces, ESLint layer rules, Node test runner, Husky, GitHub Actions |
| Rust API | Axum workspace with the same layers. It is a scaffold and the site does not use it yet |

---

## Meteora Integration

The game has no price logic of its own. Each mechanic is a DBC setting:

| In the game | In Meteora DBC | Value |
| --- | --- | --- |
| 16 price rows | Curve segments, `buildCurveWithLiquidityWeights` | Market cap 0.09 to 0.9 SOL |
| Ice armour | Liquidity weights | 4x in rows 4, 8 and 12, 8x in row 16 |
| Melting shield | Fee scheduler, exponential | 2000 to 100 bps, 36 periods, 180 seconds |
| Boss health | Quote reserve against the migration threshold | 0.2532 SOL |
| The final blow | `PartialFill` swap at the end of the curve | Takes only what is still needed |
| The boss falls | Migration to DAMM v2 | 2% pool fee, 100% of the liquidity locked |
| Creator's share | `creatorTradingFeePercentage` | 50% of the fee after Meteora's 20% |

| Component | File | Description |
| --- | --- | --- |
| **Raid config** | [`raid-config.ts`](apps/web/src/infrastructure/meteora/raid-config.ts) | Curve, fee scheduler, migration and liquidity lock for every raid |
| **Curve rules** | [`curve.ts`](apps/web/src/domain/curve.ts) | Prices, row costs, multiples and sale values, tested against the SDK |
| **Launch** | [`launch.ts`](apps/web/src/infrastructure/meteora/launch.ts) | Builds the config, the pool with its opening buy, and the graduation |
| **Swaps** | [`dbc-swap.ts`](apps/web/src/infrastructure/meteora/dbc-swap.ts) | `swap2` with wrapped SOL and a minimum output |
| **Raids** | [`devnet-raids.ts`](apps/web/src/infrastructure/meteora/devnet-raids.ts) | Quotes taps and sales, sells in DAMM v2, graduates won raids |
| **Trades** | [`chain-reader.ts`](apps/web/src/infrastructure/meteora/chain-reader.ts) | Reads pools and decodes swap events into rankings and replays |
| **Sealed orders** | [`sealed-orders.ts`](apps/web/src/infrastructure/meteora/sealed-orders.ts) | Seals a transaction and sends it only when seal and signature match |

### Endpoints in Use

| Service | Endpoint | Purpose |
| --- | --- | --- |
| Solana RPC | `DEVNET_RPC_URL` | Pools, trades, balances and sending transactions |
| Jupiter price API | `https://lite-api.jup.ag/price/v3` | SOL price for market caps in dollars |
| Solscan | `https://solscan.io` with `cluster=devnet` | Every transaction link in the app |

---

## Architecture

### System Overview

```mermaid
flowchart LR
  P[Raider: Quick play or own wallet] -->|tap, sell, launch| W[Web app and board]
  W -->|box, amount, address| S[Next.js routes]
  S -->|unsigned transaction and seal| W
  W -->|signature| S
  S -->|send| DBC[Meteora DBC pool]
  S -->|read pool and swap events| DBC
  DBC -->|0.2532 SOL raised| G[Graduation by the server]
  G --> D[Meteora DAMM v2 pool, liquidity locked]
  P -->|sell after the raid| D
  J[Jupiter price] --> S
  S --> R[Board, ranking, replay, profiles]
```

### One Raid, End to End

```mermaid
sequenceDiagram
    participant C as Creator
    participant R as Raider
    participant B as Browser
    participant S as Server
    participant M as Meteora DBC
    participant D as Meteora DAMM v2

    C->>S: launch(name, ticker, picture)
    S-->>C: transaction to sign
    C->>M: create pool and opening buy
    R->>B: tap a box ahead of Santa
    Note over B: the trap waits, nothing is spent
    B->>S: Santa touched the box
    S->>M: read price, quote the swap
    S-->>B: sealed transaction with a minimum output
    B->>S: signature
    S->>M: swap2
    M-->>B: hit confirmed
    Note over M: fee melts from 20% to 1%
    R->>M: final blow, threshold reached
    S->>D: migrate, lock liquidity
    R->>D: sell or hold
```

### Raid phases

| Phase | What happens |
| --- | --- |
| Launch | The pool opens at 0.09 SOL market cap. With an opening buy, Santa starts in row 4. |
| Shield | For 3 minutes the fee melts from 20% to 1%, one step per column. |
| Overtime | The fee stays at 1%. A raid has no time limit. |
| Finish line | From row 14 on Krampus comes out. The last ice row is 36% of the raid. |
| Boss down | The curve is complete. Trading pauses for a few seconds. |
| Graduated | The coin trades in DAMM v2 with a 2% fee and locked liquidity. |

### Code layers

Dependencies point inward only, and ESLint enforces it.

| Layer | Folder | Holds |
| --- | --- | --- |
| Domain | [`src/domain`](apps/web/src/domain) | Curve, fee, taps and money. No framework |
| Application | [`src/application`](apps/web/src/application) | Raid session, ranking, replay and the ports they need |
| Infrastructure | [`src/infrastructure`](apps/web/src/infrastructure) | Meteora, Solana, wallets and storage |
| Presentation | [`src/app`](apps/web/src/app) | Pages, routes, the board and the docs |

---

## How It Works

### Raider Flow

```
Login → Get test SOL → Join a raid → Strike or trap → Sell or auto sell → Beat the boss
```

1. **Login**: Quick play makes a test wallet in one tap. Your own wallet works too.
2. **Fund**: the red button sends 0.05 test SOL when you have none.
3. **Tap**: strike to buy now, or set a trap ahead of the price.
4. **Decide**: sell at any time, set an auto sell, or hold for the finish.
5. **Finish**: when the boss falls, sell in the DAMM v2 pool or keep the coins.

### Creator Flow

```
Name and ticker → Picture → Opening buy? → Sign once → The raid is live
```

A launch costs about 0.02 SOL, or 0.0358 SOL with the opening buy. Every raid uses the same config, so a creator cannot change the curve, the fee or the lock.

### How a tap reaches Solana

```
Tap → Server checks the pool → Builds and seals → You sign → Seal and signature checked → Sent → Confirmed
```

The server never holds a player's key. It cannot send a trade without your signature, and a changed transaction breaks the seal. If the price moves too far, the program refuses the trade.

---

## Setup

Requirements: Node.js 22 and pnpm 10. Rust is only needed for the API scaffold.

### Web App

```bash
pnpm install
pnpm dev:web
```

Open http://localhost:3000. Without the settings below the pages load, but the site says that devnet is not answering. The docs at `/docs` work without any settings.

### Your own raid server on devnet

Each step only simulates until you add `--send`.

```bash
pnpm devnet wallet
pnpm devnet config --send
```

1. `wallet` creates a test wallet in `apps/web/.env.local`. Fund its address at [faucet.solana.com](https://faucet.solana.com).
2. `config` creates the raid config on DBC and saves its address.
3. Restart `pnpm dev:web`. Anyone can now launch a coin on your site.

`pnpm devnet raid` starts a raid from the terminal, and `pnpm devnet graduate --pool <POOL>` moves a won one.

### Checks and Tests

```bash
pnpm check
```

It runs ESLint with the layer rules, TypeScript, 68 web tests, `cargo fmt`, `clippy` and the Rust tests. CI runs the same checks and a production build on every push.

### Environment Variables

| Variable | Where | Purpose |
| --- | --- | --- |
| `DEVNET_RPC_URL` | `.env.local`, Vercel | Solana devnet RPC. Use a private one for a crowd: the public RPC only carries one or two players |
| `DEVNET_WALLET` | `.env.local`, Vercel | Key of the server's test wallet. It pays for graduations and gives out test SOL |
| `DEVNET_RAID_CONFIG` | `.env.local`, Vercel | Address of the DBC config that every raid uses |

Never put a wallet with real money here.

---

## On-chain Addresses (Solana devnet)

| Account | Address |
| --- | --- |
| Meteora DBC program | [`dbcij3LWUppWqq96dh6gJWwBifmcGfLSB5D4DuSMaqN`](https://solscan.io/account/dbcij3LWUppWqq96dh6gJWwBifmcGfLSB5D4DuSMaqN?cluster=devnet) |
| Meteora DAMM v2 program | [`cpamdpZCGKUy5JxQXB4dcpGPiikHawvSWAd6mEn1sGG`](https://solscan.io/account/cpamdpZCGKUy5JxQXB4dcpGPiikHawvSWAd6mEn1sGG?cluster=devnet) |
| Tap Raid config | [`8adBojzBxRGuhtEiYbivEW1CqkZkWmvhN5fiNZXXCsNa`](https://solscan.io/account/8adBojzBxRGuhtEiYbivEW1CqkZkWmvhN5fiNZXXCsNa?cluster=devnet) |
| $ELF, DBC pool | [`4ehs3Hv7w7NJgQRt9LLTD8c5hZiUz86AiPpmEd3HfpkQ`](https://solscan.io/account/4ehs3Hv7w7NJgQRt9LLTD8c5hZiUz86AiPpmEd3HfpkQ?cluster=devnet) |
| $ELF, DAMM v2 pool | [`4WgypGpSZ4fsyTDZRGdK5x8n2efKLpAWy8GqMHxspogs`](https://solscan.io/account/4WgypGpSZ4fsyTDZRGdK5x8n2efKLpAWy8GqMHxspogs?cluster=devnet) |

---

## Evidence

One full raid, $ELF, on 27 December 2026. It took 3 minutes and 53 seconds, with 9 wallets, 0.3412 SOL of volume and 31 transactions from launch to graduation. None failed. It is the raid in the video and in the clips above, and all 9 wallets belong to the team.

### From launch to graduation

| Time (UTC) | Step | Transaction |
| --- | --- | --- |
| 17:14:43 | Launch of $ELF with an opening buy of the first 3 rows | [`5tAXphks…jRq2`](https://solscan.io/tx/5tAXphks5u9nYgTA1Cro7hd3yZTrKHFpKf4g9EUgMYmC9XnoywYWe879P5PPSwDESygHuRh1DWpvCFoBiRgvjRq2?cluster=devnet) |
| 17:14:57 | First strike | [`2UZZ5Jnr…k1wE`](https://solscan.io/tx/2UZZ5JnrL3mFdCQw1fEYkAByb1DhysaProi1gtMfiA7ozrr6rp7CJgpS7myWdQXPagUr3WubSoHTGSFrazsqk1wE?cluster=devnet) |
| 17:15:14 | A trap of 0.002 SOL fires when Santa touches it | [`45ZSwGNB…J83y`](https://solscan.io/tx/45ZSwGNBMX2BKm8WaTWxQ4KXtXtnku8WTgCVCksM2kzdpGTpgb44q7Q7WwSzX8ixjeMCB9XMLHwnVRvvHgjCJ83y?cluster=devnet) |
| 17:15:28 | A rival sells and Santa drops 3 rows | [`5LzD3YHE…M3dE`](https://solscan.io/tx/5LzD3YHEGiRdeU1NBvZuxK2m9Q3cjSN9Eeghfh7icEBCehCb5bdK2LwUNSUW4Tsa7MFHu3kh7P9Vo4QGmukiM3dE?cluster=devnet) |
| 17:15:51 | The auto sell goes through at its target | [`4BFqzSaL…RgXc`](https://solscan.io/tx/4BFqzSaLrhfVXVQzGjfJ7at1R5pCs2pf52XLm1YRAV3nnfVoUSzivpmvHzHEFqzGjwsCHJ274i9WcuytL78RRgXc?cluster=devnet) |
| 17:18:37 | Final blow, the threshold is reached | [`JdHHEWrh…fngx`](https://solscan.io/tx/JdHHEWrhTZz4caKrWKwztAY3JKF1s5KKmCEbSvBC1RAXVgsRbJGw9W5E2mhHKoMokzEsbHjyAkXz5NV4sNAfngx?cluster=devnet) |
| 17:18:41 | The server moves the pool to DAMM v2 | [`56mXQyY7…UDPX`](https://solscan.io/tx/56mXQyY7wtePHo4MB3SxFwCegxNHnM9s4ajC5VvAXpiA7PW96YFiPYPqU6J4jMyKpUQfZMs3fGgrjS1dodxTUDPX?cluster=devnet) |

The pool moved to DAMM v2 four seconds after the final blow.

### Rules the program enforces

- **Fee**: DBC takes the fee of the current 5 second period, whoever sends the trade.
- **Minimum output**: a swap that returns too few coins fails as a whole.
- **Finish**: the curve ends at the migration threshold. Then it takes no more trades, and anyone may start the move to DAMM v2.
- **Lock**: the DAMM v2 positions are permanently locked, and only their fees can be claimed.

---

## What is real and what is not

| Part | Status |
| --- | --- |
| Pools, coins, trades, graduation | Real transactions on Solana devnet |
| SOL | Test SOL without value |
| Market caps in dollars | Pool value in SOL times the live SOL price |
| Raiders in the evidence and the video | Wallets of the team |
| Traps and auto sells | Run in the open page, not on chain. They stop when the page closes |
| Rust API | A scaffold, not used by the site |

There are no bots, no made-up trades and no user or revenue numbers. A multiple such as `5.2x` holds only if the boss falls and you sell before the others. Early buyers gain from later buyers, and later buyers can lose.

---

## Roadmap

Not built yet:

- Mainnet raids, paid in USDC with a larger boss. They stay closed until the game is tested and the rules for each country are clear.
- Traps that run without an open page.
- A claim button for creator fees.
- Raids with different curves and bosses.
- A database for trade history, shared between server instances.

---

## Checklist

- [x] DBC config with 16 weighted segments and a melting fee, created on devnet
- [x] Coin, pool and opening buy in one transaction
- [x] Strikes, traps, sales and auto sells as real swaps
- [x] Automatic move to DAMM v2 with permanently locked liquidity
- [x] Selling in the DAMM v2 pool after the raid
- [x] Ranking, profiles and replay from on-chain trades
- [x] Quick play wallet and Wallet Standard login
- [x] Guide in the game and player docs
- [x] 68 web tests and CI

---

## Shipmas Submission

| | |
| --- | --- |
| **Event** | Shipmas by Meteora |
| **Built on** | Meteora Dynamic Bonding Curve and DAMM v2 |
| **Network** | Solana devnet |
| **Live demo** | <https://tap-raid.vercel.app> |
| **Video** | <https://youtu.be/hBSmVLia09c> |
| **Docs** | <https://tap-raid.vercel.app/docs> |
| **Repository** | <https://github.com/0xpochita/tap-raid> |
| **Evidence** | [Addresses](#on-chain-addresses-solana-devnet) · [Transactions](#evidence) |

Tap Raid is an independent project and is not made by Meteora.

## Contributing

Architecture, interface and commit rules are in [AGENTS.md](AGENTS.md).

## License

No license has been chosen yet. All rights reserved until a license file is added.

---

> Every coin is a boss fight · Tap Raid
