# SOLSCAN API

Server functions live in `src/lib/solana/api.ts`. The browser calls them through TanStack Start. There is no public API key.

| Function | Method | Input | Output |
| --- | --- | --- | --- |
| `scanPortfolio` | POST | `{ address }` | Balances, batched metadata, prices, independent scores, alerts, wallet window |
| `inspectMint` | POST | `{ mint }` | One asset record without a wallet balance |
| `resolveInput` | POST | `{ q }` max 200 chars | mint, wallet, token account, candidates, or not found |
| `fetchMintCore` | POST | `{ mint }` | Parsed mint, extensions, metadata, supply |
| `fetchMintIntel` | POST | `{ mint }` | RugCheck holders and external notes. Their score is not our score |
| `fetchMintMarket` | POST | `{ mint }` | Up to 6 DexScreener Solana pairs |
| `fetchMintActivity` | POST | `{ mint }` | Latest 25 signatures and an incompleteness note |
| `fetchCreator` | POST | `{ address }` | SOL balance and latest 15 signatures |
| `fetchWallet` | POST | `{ address }` | Balance, sliced token accounts, empty rent, recommendations |
| `fetchRadar` | GET | none | Cached DexScreener profiles and boosts, Solana only |
| `fetchHealth` | GET | none | RPC slot, DexScreener, RugCheck summary |
| `prepareCleanup` | POST | `{ owner, accounts[1..12] }` | Eligible accounts, zero service fee, simulation |
| `submitCleanup` | POST | `{ tx }` base64, max 20k | Signature only after confirmation, or a rejection reason |

## Portfolio upstream calls

| Provider | Call | Auth |
| --- | --- | --- |
| Solana RPC | `getBalance`, `getTokenAccountsByOwner` (SPL and Token-2022, base64 slice), `getMultipleAccounts`, `getSignaturesForAddress`, `getTransaction` | None. Finalized commitment on account reads |
| `https://lite-api.jup.ag/tokens/v2/search` | Batches of 50 mint addresses | None |
| `https://lite-api.jup.ag/price/v3` | Batches of 50 mint ids | None |

Jupiter's organic score is not copied into the SOLSCAN score. A mint missing from the price payload is UNPRICED.

## Scanner upstream calls

| Provider | Call | Auth |
| --- | --- | --- |
| `https://api.mainnet-beta.solana.com` | Account, supply, signature, and token-account methods, then publicnode failover | None |
| DexScreener | Token, search, profile, and boost endpoints | None |
| RugCheck | Token report and USDC summary for health | None |

## Caching

In-memory, per server instance. Portfolio scans about 35 seconds. Token metadata about 2 minutes. Prices about 30 seconds. Duplicate scans of the same address share one in-flight request. Not a shared database.
