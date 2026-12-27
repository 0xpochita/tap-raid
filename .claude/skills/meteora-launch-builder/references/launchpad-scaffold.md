# fun-launch scaffold

`scaffolds/fun-launch` in `meteora-invent` is a DBC launchpad: explore page, token page with chart and
trades, and a create page. Next.js 15 with the pages router, React 19, Tailwind,
`@meteora-ag/dynamic-bonding-curve-sdk@^2.0.0`, web3.js v1 and `@jup-ag/wallet-adapter`.

Official notes: the `meteora` skill, `references/scaffolds.md`, and
<https://docs.meteora.ag/invent/scaffold/fun-launch.md>.

## Use it or borrow from it

| Situation | Do |
|---|---|
| New launchpad, no frontend yet | Start from the scaffold |
| Existing app, such as Tap Raid | Read it for patterns. Do not copy pages in |

Tap Raid uses Next.js 16 with the app router and clean architecture. Pages, API routes and contexts
from the scaffold do not fit without a rewrite.

## Set up

```bash
git clone https://github.com/MeteoraAg/meteora-invent && cd meteora-invent
pnpm install
cp scaffolds/fun-launch/.env.example scaffolds/fun-launch/.env
pnpm --filter @meteora-invent/scaffold/fun-launch dev
```

| Variable | Meaning |
|---|---|
| `RPC_URL` | One RPC, so one network per deployment |
| `POOL_CONFIG_KEY` | DBC config for new pools. Create it on the same network as `RPC_URL` |
| `NEXT_PUBLIC_POOL_CONFIG_KEY` | Comma-separated configs shown on the explore page. Read by the code, missing from `.env.example` |
| `R2_*` | Cloudflare R2 bucket for pictures and metadata |

The user fills in the secrets. Do not ask for them in chat.

## Useful files

| File | Shows |
|---|---|
| `src/pages/api/upload.ts` | Upload metadata, then build a pool on an existing config |
| `src/pages/create-pool.tsx` | Mint keypair and wallet signing in the browser |
| `src/pages/api/graduation-lp.ts` | Reading locked liquidity from a config |
| `src/components/TokenHeader/BondingCurve.tsx` | Graduation progress |
| `src/hooks/useSendTransaction.ts` | Sending a signed transaction |

## Fix before production

Read at commit `bdc994c`:

- **`src/pages/api/send-transaction.ts` is an open relay.** It sends any signed transaction it is
  given, logs the whole request body, and has its simulation commented out. Limit it to transactions
  the app built, simulate first, add rate limits, and drop the log.
- Its request type accepts `additionalSigners` as keypairs. Never send a keypair over HTTP.
- Token lists and live prices come from `datapi.jup.ag` and `trench-stream.jup.ag`. Devnet coverage
  is not verified. Expect an empty explore page on devnet, and read pools with
  `client.state.getPoolsByConfig` instead.
- There is no network switch. Two tabs need two sets of settings, see `tap-raid.md`.
- After graduation, trading must move to DAMM v2.
