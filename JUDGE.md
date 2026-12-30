# Tap Raid: judge guide

This file is written for judges and for anyone who reviews the repository. Every claim points to a file, a test, a command or a devnet transaction that you can check yourself. Nothing here needs keys, funds or an account.

- **Project:** Tap Raid, a token launch you play together as a boss fight.
- **Event:** Shipmas by Meteora.
- **Built on:** Meteora Dynamic Bonding Curve (DBC) and DAMM v2.
- **Network:** Solana mainnet as a beta with real SOL, and devnet as a free demo. This guide uses the demo.
- **Live demo:** <https://tap-raid.vercel.app>
- **Video:** <https://youtu.be/hBSmVLia09c> (2 minutes)
- **Player docs:** <https://tap-raid.vercel.app/docs>
- **Status:** beta, not audited.

---

## 1. Five minute path

### In the browser

1. Open <https://tap-raid.vercel.app/devnet> and press **Login**, then **Quick play**. A test wallet is ready in one tap.
2. Press **Join raid**, or **Launch coin** if no raid is running.
3. In the raid, press **Get test SOL**. You receive 0.05 devnet SOL.
4. Press **Strike**. The board shows **Hit! Confirmed on Solana** with a link to Solscan.
5. Tap a box ahead of Santa to set a trap. Tap it again to cancel.
6. Press **Set an auto sell** and pick a row, or press **Sell**.
7. Open a [won raid](https://tap-raid.vercel.app/devnet/raids/4ehs3Hv7w7NJgQRt9LLTD8c5hZiUz86AiPpmEd3HfpkQ) and press **Watch replay**.

If the site says that devnet is not answering, use the video and the commands below. They show the same product.

### In the terminal

```bash
pnpm install
pnpm verify
```

`pnpm verify` reads the devnet accounts, compares them with the code and replays three rejections by simulation. It signs nothing and sends nothing. Expected output:

```
ok    The curve on chain is the curve in the code: 16 segments
ok    The fee melts from 20% to 1% in 36 steps: fee scheduler, 5 seconds a step
ok    The boss falls at 0.2532 SOL: 253150326 lamports
ok    All liquidity will be locked: 100%
ok    The $ELF raid was won and moved: 4ehs3Hv7w7NJgQRt9LLTD8c5hZiUz86AiPpmEd3HfpkQ
ok    Its DAMM v2 liquidity is locked for good: 4WgypGpSZ4fsyTDZRGdK5x8n2efKLpAWy8GqMHxspogs
ok    A tap after the boss fell: rejected with PoolIsCompleted (6013)
ok    A tap that would get too few coins: rejected with ExceededSlippage (6002)
ok    Graduating before the boss falls: rejected with NotPermitToDoThisAction (6022)

All checks passed. Nothing was signed or sent.
```

The last two checks need a raid that is still running. Without one they are skipped, and the output says so.

`pnpm check` runs the 68 web tests, the linters, the type checks and the Rust checks. For the web part alone, without Rust, use `pnpm check:web`.

---

## 2. Where to look, by question

| Question | Where to see it |
| --- | --- |
| **Is it a working product?** | Launch, buy, trap, sell, auto sell, graduation and selling in DAMM v2 are real devnet transactions. See the README's [Evidence](README.md#evidence). |
| **How deep is the Meteora part?** | The game has no price logic of its own. Rows, ice, shield, boss health and the finish are DBC settings in [`raid-config.ts`](apps/web/src/infrastructure/meteora/raid-config.ts). The README maps [each mechanic to its setting](README.md#meteora-integration). |
| **What is new?** | A tap grid for a token launch. A miss makes no purchase, and the anti-sniper fee is a choice that players see and weigh. |
| **Is it fun and clear?** | The [video](https://youtu.be/hBSmVLia09c), the clips in the [README](README.md#see-it-in-action), the guide in the game and [35 pages of docs](https://tap-raid.vercel.app/docs). |
| **Is it honest?** | No mock data, no bots, no odds. Losses are shown as losses, and every multiple says "if the boss falls". |
| **Is the code sound?** | Layers enforced by ESLint ([`eslint.config.mjs`](apps/web/eslint.config.mjs)), 68 web tests, and [CI](.github/workflows) with a production build. The rules are in [AGENTS.md](AGENTS.md). |

---

## 3. Claims and how to check them

| Claim | How to check |
| --- | --- |
| Our curve is the one Meteora runs | `pnpm verify`, and the test "both bosses match the curve built by the Meteora SDK" in [`raid-config.test.ts`](apps/web/src/infrastructure/meteora/raid-config.test.ts) |
| A box never promises more than the finish price pays | "a box promises no more than the finish price pays" in [`curve.test.ts`](apps/web/src/domain/curve.test.ts) |
| A tap keeps the minimum it showed | "taps of any size keep their minimum until the boss falls" in [`curve.test.ts`](apps/web/src/domain/curve.test.ts), and `ExceededSlippage` in `pnpm verify` |
| A trap can be cancelled and costs nothing | "a second tap on a waiting box cancels it and returns the money" in [`live-raid-session.test.ts`](apps/web/src/application/live-raid-session.test.ts) |
| A trap below the price buys after a sale | "a box below Santa buys once a sale brings the price down to it" in the same file |
| An auto sell sells once and at its row | "an auto sell waits for its row, then sells everything once" in the same file |
| A tap outside its box, budget or limits is refused | The test with that name in [`live-tap.test.ts`](apps/web/src/domain/live-tap.test.ts) |
| The final blow leaves no dust behind | "the final blow offers the whole tap, so no dust keeps the boss alive" in the same file |
| Trades from outside the app count too | "a sale from outside the app heals the boss" in [`live-raid.test.ts`](apps/web/src/domain/live-raid.test.ts) |
| The replay shows every trade | "a replay ends with every trade of the raid" in [`read-raid.test.ts`](apps/web/src/application/read-raid.test.ts) |
| The server never holds a player's key | [`browser-wallet.ts`](apps/web/src/infrastructure/browser-wallet.ts) signs in the browser with a key that cannot be exported, and [`sealed-orders.ts`](apps/web/src/infrastructure/meteora/sealed-orders.ts) only accepts a signature |
| A wallet cannot swap the transaction | "a transaction the wallet changed gives no signature" in [`unsigned-transaction.test.ts`](apps/web/src/infrastructure/unsigned-transaction.test.ts) |
| The numbers in the docs are the numbers in the code | [`doc-files.test.ts`](apps/web/src/infrastructure/doc-files.test.ts) compares the tables |
| Liquidity is locked for good after a win | `pnpm verify` compares locked and total liquidity of the $ELF pool |

---

## 4. What is real and what is not

| Part | In the devnet demo |
| --- | --- |
| Meteora DBC and DAMM v2 | Meteora's own programs on devnet, not copies |
| Coins, pools and trades | Real transactions |
| SOL | Test SOL without value |
| Dollar values | Pool value in SOL times the live SOL price from Jupiter |
| Raiders in the evidence, clips and video | Nine wallets of the team |
| Traps and auto sells | Run in the open page, not on chain |
| Rust API | A scaffold that the site does not use |

No revenue or user numbers are claimed.

---

## 5. Addresses

| Account | Address |
| --- | --- |
| Meteora DBC program | `dbcij3LWUppWqq96dh6gJWwBifmcGfLSB5D4DuSMaqN` |
| Meteora DAMM v2 program | `cpamdpZCGKUy5JxQXB4dcpGPiikHawvSWAd6mEn1sGG` |
| Tap Raid config | `8adBojzBxRGuhtEiYbivEW1CqkZkWmvhN5fiNZXXCsNa` |
| $ELF, DBC pool | `4ehs3Hv7w7NJgQRt9LLTD8c5hZiUz86AiPpmEd3HfpkQ` |
| $ELF, DAMM v2 pool | `4WgypGpSZ4fsyTDZRGdK5x8n2efKLpAWy8GqMHxspogs` |

Open any of them at `https://solscan.io/account/<ADDRESS>?cluster=devnet`.

---

## 6. Repository map

| Path | What it is |
| --- | --- |
| [`apps/web/src/domain`](apps/web/src/domain) | Curve, fee, taps, launches and money. No framework, no network |
| [`apps/web/src/application`](apps/web/src/application) | Raid session, ranking, careers, replay and docs search |
| [`apps/web/src/infrastructure/meteora`](apps/web/src/infrastructure/meteora) | Everything that touches DBC, DAMM v2 and Solana |
| [`apps/web/src/app`](apps/web/src/app) | Pages, API routes, the board, the guide and the docs |
| [`apps/web/content/docs`](apps/web/content/docs) | The player docs in Markdown |
| [`apps/web/scripts`](apps/web/scripts) | `verify.ts` and the launch steps for both networks |
| [`crates`](crates), [`apps/api`](apps/api) | Rust API scaffold with the same layers |
| [`AGENTS.md`](AGENTS.md) | Architecture, code, interface and commit rules |

---

## 7. Known limits

- Not audited, and mainnet is a beta.
- Traps and auto sells stop when the page closes.
- The public devnet RPC carries one or two players. A crowd needs a private RPC in `DEVNET_RPC_URL`.
- Trade history is kept per server instance and is read again from the chain after a restart.
- Creators earn fees on chain, but the site has no claim button yet.
- A Quick play wallet lives in one browser and cannot be backed up. It is for test money only.
