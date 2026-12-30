# SOLSCAN instructions

Read `MASTER_SPEC.md`, `IMPLEMENTATION_STATUS.md`, `SECURITY.md`, `API_SPEC.md`, and `DATABASE_SCHEMA.md` before changing the engine.

- Do not invent balances, holder tables, scores, or radar rows.
- If a provider fails, show UNKNOWN. Do not coerce that into a safe score.
- Do not copy RugCheck's score into the SOLSCAN number. You may quote their notes and label the source.
- Do not mark a feature VERIFIED without a live response recorded in `ACCEPTANCE_EVIDENCE.md`.
- Never request or store seed phrases or private keys.
- Cleanup transactions may only close zero-balance token accounts and must return rent to the signer.
- Do not add a fee wallet or fee percentage until server-side admin authorization exists.
- Do not enable auth middleware on public scan functions unless sign-in is an explicit product decision. With auth disabled, `authMiddleware` must not be imported.
- Keep signature and holder reads bounded. Say so in the UI.
- New chain integrations need a real request against current data before the UI calls them connected.
