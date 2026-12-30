# SOLSCAN security

## Custody

SOLSCAN is non-custodial.

- It never asks for a seed phrase, private key, password, or recovery phrase.
- It never stores wallet secrets. The browser may remember a public address.
- It never auto-signs, swaps, sells, or closes accounts.
- Connect uses Phantom, Solflare, Backpack, or another injected provider only after a click.
- Narrow screens can open the same origin inside Phantom or Solflare. That is still an explicit wallet session.
- The only chain write is an optional close of token accounts whose balance was re-read as zero.

## Cleanup transaction guard

`prepareCleanup` re-fetches every selected account and drops anything that is not a zero-balance token account owned by the stated wallet.

`submitCleanup` decodes the signed transaction and rejects it unless:

- every instruction is SPL Token or Token-2022
- the data byte is CloseAccount (`9`)
- the rent destination and authority are the fee payer
- there are 1–12 instructions
- the configured service fee is 0 and no treasury wallet is set

Success is reported only after `getSignatureStatuses` shows confirmed or finalized.

## Data honesty

- Portfolio scores are computed in `src/engine/scoring` from on-chain authorities and labeled Jupiter fields.
- Jupiter organic score is discarded (`organicScore: null` on the asset record).
- The token scanner score in `src/lib/solana/score.ts` does not reuse RugCheck's number.
- Failed providers become UNKNOWN. They do not raise the score.
- Holder percentages, liquidity, and 24h change are market estimates with a source and time. They are not executable quotes.
- Missing prices render as UNPRICED. NFT floors are not invented.
- Signature history is capped.
- Metadata and icons are https URLs only. The UI uses `<img>` and a text fallback. It does not inject markup.
- The embedded denylist is empty. Absence from it is not safety.

## Secrets and abuse

- No API keys are shipped. Jupiter's public lite host is called from the server.
- RPC and HTTP calls run on the server, with a short in-memory cache and in-flight dedupe.
- Portfolio scans cap the mint batch so one wallet cannot fan out without a bound.
- Admin fee and denylist editors are not exposed.

## What this does not protect against

A high score can miss rugs, wash trades, and off-chain lies. Public RPC nodes rate-limit holder methods, so concentration comes from Jupiter's reported top-holder share and is labeled as such. This is research software, not financial, legal, or investment advice.
