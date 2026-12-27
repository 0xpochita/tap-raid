# Tap Raid

Next.js web app and Rust API in one repository. Needs Node 22+, pnpm and rustup.

```sh
pnpm install   # also installs the git hooks
pnpm dev       # web http://localhost:3000, API http://127.0.0.1:8080
pnpm check     # lint, types and tests
```

Set `API_URL` for the web app and `API_ADDR` for the API to override the defaults.
Architecture and contribution rules: [AGENTS.md](AGENTS.md).
