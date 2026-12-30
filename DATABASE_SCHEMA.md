# Database schema

No application database is used.

Auth and Postgres stay off. Public scans must work without an account, and a world-writable table would be the wrong place for wallet notes or fee settings.

## What is stored

| Store | Data | Scope |
| --- | --- | --- |
| Browser `localStorage` key `solscan.v1` | Connected public address, wallet name, optional pasted public address, last 12 scan labels | This device only. Cleared from Settings |
| Server memory | Short TTL cache of RPC, Jupiter, DexScreener, and RugCheck responses | Lost on restart. Not user data |

## Deliberately not stored

- Seed phrases, private keys, signed transaction archives
- Global user counts
- Revenue ledger
- Admin audit log
- Threat-list edits

Those need a real operator identity and server-side authorization. They are BLOCKED, not faked.

## Future tables (not created)

If accounts are enabled later, the minimum shape is:

- `scans(id, user_id, kind, address, score, created_at)` scoped by the verified user id
- `audit_log(id, actor_id, action, payload, created_at)` append-only
- `fee_config` a single row writable only by an admin role

Do not add those tables until `authMiddleware` guards every query.
