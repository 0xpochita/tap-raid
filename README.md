# Tap Raid

Next.js web app and Rust API in one repository. Needs Node 22+, pnpm and rustup.

```sh
pnpm install   # also installs the git hooks
pnpm dev       # web http://localhost:3000, API http://127.0.0.1:8080
pnpm check     # lint, types and tests
```

The site reads every coin, raid and raider from Solana devnet and needs the settings below. Without
them it says that devnet is not answering. `pnpm dev:web` starts the site alone.

## Devnet raids

Real Meteora pools on Solana devnet, paid with devnet SOL. Each step simulates first and sends only with
`--send`.

```sh
pnpm devnet wallet                  # test wallet in apps/web/.env.local, then fund its address
pnpm devnet config --send           # raid config, paid in SOL
pnpm devnet graduate --pool <POOL> --send
```

Restart `pnpm dev` after the config step so the site reads the new settings. Then anyone can launch a
coin on the site. `pnpm devnet raid` and the button on a won raid do the same from the terminal and
the page.

The public devnet RPC allows about 30 requests in 10 seconds, enough for one or two players. Put a
private devnet RPC in `DEVNET_RPC_URL` for a real crowd; the limits then switch off.

Architecture and contribution rules: [AGENTS.md](AGENTS.md).
