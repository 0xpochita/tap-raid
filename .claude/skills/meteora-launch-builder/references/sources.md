# Sources

Verified on 2026-12-27. Check again before a release, and whenever an installed version differs.

## Repositories

| Repository | Commit | Date | Version |
|---|---|---|---|
| [meteora-invent](https://github.com/MeteoraAg/meteora-invent) | `bdc994c` | 2026-11-25 | Official skill 2.1.0 |
| [dynamic-bonding-curve](https://github.com/MeteoraAg/dynamic-bonding-curve) | `4d8f638` | 2026-12-04 | Program 0.2.3 |
| [damm-v2](https://github.com/MeteoraAg/damm-v2) | `ebaab5e` | 2026-12-17 | Program 0.2.6 |
| [dynamic-bonding-curve-sdk](https://github.com/MeteoraAg/dynamic-bonding-curve-sdk) | `d8e9878` | 2026-12-27 | SDK 3.0.1, IDL 0.2.2 |
| [damm-v2-sdk](https://github.com/MeteoraAg/damm-v2-sdk) | `9ef21d3` | 2026-12-27 | SDK 2.0.1, IDL 0.2.6 |

Source versions are not proof of what is deployed.

## Docs

- <https://docs.meteora.ag/agents/skill>
- <https://docs.meteora.ag/developer-guides/dbc>
- <https://docs.meteora.ag/developer-guides/damm-v2>
- <https://docs.meteora.ag/invent/actions>
- <https://docs.meteora.ag/invent/scaffold/fun-launch>

## Packages used for the code

`@meteora-ag/dynamic-bonding-curve-sdk@2.0.0`, `@meteora-ag/cp-amm-sdk@1.5.1`,
`@solana/web3.js@1`, `@solana/spl-token`, `bn.js`, TypeScript 5.9 in strict mode.

## Kit releases

DBC SDK 3.0.0 and DAMM v2 SDK 2.0.0 are breaking. From their changelogs:

| web3.js v1 line | Kit line |
|---|---|
| `new DynamicBondingCurveClient(connection, commitment)` | `new DynamicBondingCurveClient(rpc)` |
| `new CpAmm(connection)` | `new CpAmm(rpc)` |
| `PublicKey` | `Address` |
| `BN` | `bigint` |
| Returns `Transaction` | Returns `{ instructions }` |
| `Keypair` signers | `TransactionSigner`, attached by the builder |
| Sync `derive*` | Async `derive*` |

Move only when the whole app moves: wallet library, tests and both SDKs. The official skill does not
document the Kit line yet, so read the installed `docs.md` and `CHANGELOG.md`.

## Checked on devnet

Reads and `simulateTransaction` only, on 2026-12-27. Nothing was signed or sent.

| Check | Result |
|---|---|
| `buildConfig` with both raid sizes | `CreateConfig2` succeeds, about 131,000 compute units |
| `readProgress` on live and migrated pools | Matches reserves, threshold and state |
| `buildSwap` on live DBC pools | Simulates without error |
| `buildDammSwap` on a graduated pool, found through `readProgress` | `Swap2` succeeds |
| `assertNetwork` | Accepts devnet, rejects mainnet on a devnet RPC |

## Conflicts between sources

| Topic | One source | Another | Use |
|---|---|---|---|
| SDK version | Official skill: 2.0.0 and 1.5.1 | npm latest: 3.0.1 and 2.0.1 | The official pins |
| Slippage in cp-amm 1.5.1 | `getQuote`: percent | `getQuote2`: basis points | Check which one you call |
| `damm-v2-swap` | Official `damm-v2.md`: no studio swap | `studio-actions.md` and the studio's `package.json` list it | It exists |
| `npx @meteora-ag/invent` | Suggested by a prompt | npm: 404 | Clone the repository |

## Not verified

- Any sent transaction. Config and swaps were only simulated.
- `buildPool`, `buildMigration` and `buildFeeClaim`. They were type-checked, not simulated.
- The last buy with `PartialFill` on-chain. Only the offline quote was checked.
- Whether the deployed programs match the commits above.
- Devnet coverage of `datapi.jup.ag`, `trench-stream.jup.ag` and the DAMM v2 API.
- Privy with web3.js v1 transactions.
- Keeper thresholds. They come from the docs and can change.
