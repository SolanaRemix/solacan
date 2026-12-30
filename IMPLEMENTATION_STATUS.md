# Implementation status

Statuses: PLANNED, IMPLEMENTED, INTEGRATED, TESTED, VERIFIED, BLOCKED.
VERIFIED means a live response or simulation was observed, not merely that code exists.

| Feature | Status | Evidence | Blocker |
| --- | --- | --- | --- |
| V2 connect / paste address, then auto scan | VERIFIED | Browser scan of `9AhKqL…` rendered BonkEarn, USDC, JUP, and PENGU with logos, balances, and scores. No console errors | Injected Phantom is not present in this browser, so the extension popup was not clicked |
| SPL + Token-2022 discovery | VERIFIED | Same wallet: 129 SPL accounts, 16 Token-2022, 8 zero-balance accounts hidden | — |
| Native SOL separate from wSOL | VERIFIED | 0.216966553 SOL priced from Jupiter, not added into a wSOL balance | — |
| Jupiter Token API V2 + Price API V3 | VERIFIED | BONK name, icon, holders 30.3%, liquidity about $5.39M. Price API block id present. `organicScore` stored as null | — |
| Independent asset score | TESTED | Unit tests plus live BONK score 97 with mint and freeze revoked. Active mint authority lowers the score in `src/engine/scoring/score.test.ts` | Heuristic, not a guarantee |
| Value-weighted portfolio score | TESTED | Unit test: a $1 critical token does not pull a $10,000 position down to the average. Live wallet scored from priced rows only | — |
| Unpriced and empty wallets | VERIFIED | Fresh keypair: 0 lamports, 0 assets, status `empty`. Invalid address rejected | — |
| Alerts with evidence | VERIFIED | BonkEarn transfer-fee extension surfaced as a finding. Issuer authorities on USDC stayed informational | — |
| Asset investigation | VERIFIED | BonkEarn detail showed mint, copy control, explorer link, breakdown, and evidence | — |
| Wallet history window | VERIFIED | 12 signatures, age stated as a lower bound, one non-core program id labeled as an observation | Not a full cluster |
| App shell, mobile nav, token scanner | VERIFIED | Home, Scan, Portfolio, Radar, Settings. Prior scanner, radar, NFT, and cleanup paths kept | — |
| Token mint read (authorities, supply, program) | VERIFIED | BONK and USDC via mainnet-beta | — |
| Metadata name / mutable flag | TESTED | BONK "Bonk" mutable true on the scanner path | Collection byte walk stays UNKNOWN |
| Holder distribution on the scanner | TESTED | RugCheck top holders for BONK | USDC percents can be absent; category stays UNKNOWN |
| DexScreener liquidity | VERIFIED | Prior BONK Orca probe | Scanner only. Portfolio uses Jupiter |
| Independent scanner score | TESTED | Prior BONK 94, Mad Lads 36 | — |
| NFT keep / review / high-risk | TESTED | Mad Lads supply 1, decimals 0 | No invented floor |
| Empty-account preview | TESTED | Simulated close of 2 real empty accounts. Service fee 0 | — |
| User-signed submit | IMPLEMENTED | Server allowlists CloseAccount only | Needs a wallet in the user's browser |
| Wallet connect adapters | IMPLEMENTED | Phantom, Solflare, Backpack, injected provider. Mobile deep links on narrow screens | Popup not exercised here |
| Radar profiles and boosts | TESTED | Prior 40 Solana rows | No streaming indexer |
| Admin RBAC, fee writes, denylist edits | BLOCKED | Operator page is read-only. Denylist is empty on purpose | No accounts |
| Helius DAS | BLOCKED | Not required for the portfolio scan | NFT inventory uses mint supply, not compressed DAS |
| Shared database | BLOCKED | Scan history and the last public address are `localStorage` | See DATABASE_SCHEMA.md |

## Source map

- Portfolio engine: `src/engine/portfolio`, `security`, `scoring`, `pricing`, `metadata`, `token`, `wallet`
- Portfolio UI: `src/routes/index.tsx`, `src/routes/portfolio.tsx`, `src/routes/asset.tsx`
- Existing scanner: `src/lib/solana/*`, `src/routes/scan.tsx`, `src/routes/wallet.tsx`
