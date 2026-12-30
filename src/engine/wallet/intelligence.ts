import { getSignatures, rpc } from "../../lib/solana/rpc.server.ts";
import { DENYLIST_WALLETS } from "../../lib/solana/known.ts";
import type { AssetRecord, WalletIntel } from "../types.ts";

const KNOWN_PROGRAMS = new Set([
  "11111111111111111111111111111111",
  "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA",
  "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb",
  "ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL",
  "ComputeBudget111111111111111111111111111111",
  "MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr",
  "Memo1UhkJRfHyvLMcVucJwxXeuD728EqVDDwQDxFMNo",
]);

export async function readWalletIntel(address: string, assets: AssetRecord[]): Promise<WalletIntel> {
  let rows: { signature: string; blockTime: number | null; err: unknown }[] = [];
  try {
    const sigs = await getSignatures(address, 12);
    rows = sigs.rows;
  } catch {
    rows = [];
  }
  const times = rows.map((row) => row.blockTime).filter((value): value is number => typeof value === "number").sort((a, b) => a - b);
  const oldest = times[0] ? new Date(times[0] * 1000).toISOString() : null;
  const newest = times.length ? new Date(times[times.length - 1] * 1000).toISOString() : null;
  const programs = new Set<string>();
  const sample = rows.slice(0, 5);
  await Promise.all(
    sample.map(async (row) => {
      try {
        const { result } = await rpc<{ transaction?: { message?: { accountKeys?: { pubkey?: string }[]; instructions?: { programId?: string }[] } } } | null>(
          "getTransaction",
          [row.signature, { encoding: "jsonParsed", maxSupportedTransactionVersion: 0, commitment: "finalized" }],
          12_000,
        );
        for (const ix of result?.transaction?.message?.instructions ?? []) {
          if (ix.programId && !KNOWN_PROGRAMS.has(ix.programId)) programs.add(ix.programId);
        }
      } catch {
        /* one transaction miss stays unknown */
      }
    }),
  );

  const priced = assets.filter((asset) => (asset.valueUsd ?? 0) > 0);
  const total = priced.reduce((sum, asset) => sum + (asset.valueUsd ?? 0), 0);
  const top = priced.reduce<AssetRecord | null>((best, asset) => ((asset.valueUsd ?? 0) > (best?.valueUsd ?? 0) ? asset : best), null);
  const share = top && total > 0 ? Math.round(((top.valueUsd ?? 0) / total) * 100) : null;

  return {
    sampleSize: rows.length,
    failedInSample: rows.filter((row) => row.err).length,
    oldestSampleAt: oldest,
    newestSampleAt: newest,
    ageEstimate:
      rows.length === 0
        ? "Wallet age UNKNOWN. The signature window was empty or unavailable."
        : rows.length < 12
          ? `Earliest signature in the short page is ${oldest ?? "undated"}. That is not proof of the funding date.`
          : `At least as old as ${oldest ?? "an undated signature"}. Only the latest 12 signatures were read.`,
    programsObserved: [...programs].slice(0, 8),
    programNote:
      "Program ids below appeared in the latest sampled transactions. An observation is not proof of ownership, intent, or a malicious program.",
    maliciousExposure: DENYLIST_WALLETS.includes(address)
      ? "This wallet matches the embedded denylist."
      : "No denylist match for this wallet. The embedded list is sparse, so a miss is not a clean bill of health.",
    concentration: share != null && top ? `${top.symbol} is about ${share}% of priced value.` : "Concentration UNKNOWN until prices exist.",
    ownershipNote: "Related-wallet clustering was not run. Shared counterparties would still not prove common ownership.",
  };
}
