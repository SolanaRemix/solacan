# Acceptance evidence

Observed 2026-12-30 against Solana mainnet. Figures move with the chain.

## V2 portfolio

- Public wallet `9AhKqLR67hwapvG8SA2JFXaCshXc9nALJjpKaHZrsbkw`.
- Finalized `getBalance`: 216,966,553 lamports (0.216966553 SOL) at slot 487922029 via `api.mainnet-beta.solana.com`.
- Token accounts: 129 SPL, 16 Token-2022. 8 zero-balance accounts were excluded from the asset list.
- Priced rows included BonkEarn (~$40.4k), USDC 16,380.67 (~$16,375, score 95), JUP 1,300, PENGU, USDT, and native SOL. Icons came from Jupiter https URLs.
- Jupiter Price API V3 priced BONK at about $0.000001896 with block id 487921807 and a 24h change. Freshness `live`. SOLSCAN did not store Jupiter's organic score.
- BONK mint read: supply about 87,994,156,553,985.8, mint authority null, freeze authority null, score 97.
- Portfolio score was value-weighted. Unpriced rows were excluded and labeled, not treated as safe.
- A generated empty keypair returned 0 lamports, 0 assets, status `empty`.
- `not-an-address` returned "That is not a valid Solana address."
- The same wallet in the browser showed the four largest holdings and "134 more assets" with no console errors.
- BonkEarn's asset page showed the mint, copy control, Solana Explorer link, score breakdown, and a transfer-fee finding.
- Wallet window: 12 signatures. Age text says "at least as old as" the oldest sample. Program `BGUM…` was listed as an observed interaction, not as ownership.

## Scanner path (still in the app)

- BONK program `spl-token`, mint and freeze authorities null on the earlier scanner probe.
- DexScreener and RugCheck remain on the token scanner only. RugCheck's score is not reused.
- Mad Lads mint `HRZoKgciKjjRoz7fScWtT8K4d1pCG7GtUfwY9UyhaFZf` previously scored high risk because mint and freeze authorities were still set. No floor was invented.
- Cleanup simulation of two empty accounts logged `Instruction: CloseAccount`. Service fee 0. The wallet address itself was rejected as "Not a token account."
- No signed transaction was broadcast.

## Not claimed

A clicked Phantom approval, compressed-NFT inventory via Helius, complete historical tracing, or a confirmed mainnet cleanup signature.
