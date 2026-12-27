# Tap Raid

Next.js web app and Rust API in one repository. Needs Node 22+, pnpm and rustup.

```sh
pnpm install   # also installs the git hooks
pnpm dev       # web http://localhost:3000, API http://127.0.0.1:8080
pnpm check     # lint, types and tests
```

The home page lists made-up coins, and each one opens a playable raid with simulated money
and traders. It runs entirely in the browser, so `pnpm dev:web` is enough to try it. Set `API_ADDR` to move the API.
Architecture and contribution rules: [AGENTS.md](AGENTS.md).
