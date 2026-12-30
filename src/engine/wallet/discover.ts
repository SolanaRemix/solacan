import { PublicKey } from "@solana/web3.js";
import { TOKEN_2022, TOKEN_PROGRAM } from "../../lib/solana/known.ts";
import { rpc } from "../../lib/solana/rpc.server.ts";

export const WSOL = "So11111111111111111111111111111111111111112";

export type HoldingRow = {
  mint: string;
  raw: bigint;
  accounts: number;
  program: "spl-token" | "token-2022";
};

export function asAddress(value: string) {
  try {
    return new PublicKey(value.trim()).toBase58();
  } catch {
    return null;
  }
}

export async function discoverWallet(address: string) {
  const sources: { name: string; status: "ok" | "unavailable"; detail?: string }[] = [];
  let lamports: number | null = null;
  let slot: number | null = null;
  try {
    const { result, endpoint } = await rpc<{ context?: { slot?: number }; value: number }>(
      "getBalance",
      [address, { commitment: "finalized" }],
      12_000,
    );
    lamports = result.value;
    slot = result.context?.slot ?? null;
    sources.push({ name: "SOL balance", status: "ok", detail: new URL(endpoint).host });
  } catch (err) {
    sources.push({ name: "SOL balance", status: "unavailable", detail: err instanceof Error ? err.message : "failed" });
  }

  const grouped = new Map<string, HoldingRow>();
  let zeroAccounts = 0;
  let failedProgram = false;
  for (const program of [
    { id: TOKEN_PROGRAM, name: "spl-token" as const },
    { id: TOKEN_2022, name: "token-2022" as const },
  ]) {
    try {
      const { result, endpoint } = await rpc<{ value: { pubkey: string; account: { data: [string, string] } }[] }>(
        "getTokenAccountsByOwner",
        [address, { programId: program.id }, { encoding: "base64", commitment: "finalized", dataSlice: { offset: 0, length: 72 } }],
        20_000,
      );
      sources.push({ name: `${program.name} accounts`, status: "ok", detail: `${result.value.length} via ${new URL(endpoint).host}` });
      for (const row of result.value) {
        const raw = Buffer.from(row.account.data?.[0] ?? "", "base64");
        if (raw.length < 72) continue;
        const mint = new PublicKey(raw.subarray(0, 32)).toBase58();
        const amount = raw.readBigUInt64LE(64);
        if (amount === 0n) {
          zeroAccounts += 1;
          continue;
        }
        const prev = grouped.get(mint);
        if (prev) {
          prev.raw += amount;
          prev.accounts += 1;
        } else {
          grouped.set(mint, { mint, raw: amount, accounts: 1, program: program.name });
        }
      }
    } catch (err) {
      failedProgram = true;
      sources.push({ name: `${program.name} accounts`, status: "unavailable", detail: err instanceof Error ? err.message : "failed" });
    }
  }

  return {
    lamports,
    slot,
    zeroAccounts,
    holdings: [...grouped.values()],
    failedProgram,
    sources,
  };
}
