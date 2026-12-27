# Tap Raid

Monorepo: Next.js web app (pnpm workspace) and Rust HTTP API (Cargo workspace).

## Commands

- `pnpm dev`: web on :3000 and API on :8080
- `pnpm check`: everything CI checks except the production web build
- `pnpm build`: production builds

## Architecture

Dependencies point inward only. Business rules never import a framework.

| Layer | Rust | Web |
| --- | --- | --- |
| Domain: entities and rules | `crates/domain` | `apps/web/src/domain` |
| Application: use cases and ports | `crates/application` | `apps/web/src/application` |
| Infrastructure: port implementations | `crates/infrastructure` | `apps/web/src/infrastructure` |
| Presentation and wiring | `apps/api` | `apps/web/src/app` |

Cargo enforces this through crate dependencies, ESLint through `no-restricted-imports`.
Rules that must hold live in the Rust domain; the web domain only holds display logic.

## Commits and pull requests

- Never credit an AI tool: no `Co-Authored-By` trailer, "Generated with" line,
  session link, or tool name in commit messages, PR titles or PR descriptions.
- Commit as the configured git user. Do not change the author or committer.
- Do not bypass hooks with `--no-verify`.

`.husky/commit-msg` strips attribution lines and rejects what remains; CI checks
every commit in a pull request.
