import { cached, isoNow } from "../../lib/solana/rpc.server.ts";
import type { PriceQuote } from "../types.ts";

const PRICE = "https://lite-api.jup.ag/price/v3";

type PriceRow = {
  usdPrice?: number;
  blockId?: number;
  priceChange24h?: number;
  liquidity?: number;
};

const memory = new Map<string, { at: number; row: PriceRow | null }>();
const TTL = 30_000;

export async function getPrices(mints: string[]): Promise<{ quotes: Map<string, PriceQuote>; error?: string }> {
  const quotes = new Map<string, PriceQuote>();
  const missing: string[] = [];
  const now = Date.now();
  for (const mint of mints) {
    const hit = memory.get(mint);
    if (!hit || now - hit.at > TTL) missing.push(mint);
    else quotes.set(mint, toQuote(hit.row, new Date(hit.at).toISOString()));
  }
  let error: string | undefined;
  for (let i = 0; i < missing.length; i += 50) {
    const batch = missing.slice(i, i + 50);
    try {
      const payload = await cached(`jup-price:${batch.slice().sort().join(",")}`, TTL, () => fetchPrices(batch));
      const observedAt = isoNow();
      for (const mint of batch) {
        const row = payload[mint] ?? null;
        memory.set(mint, { at: Date.now(), row });
        quotes.set(mint, toQuote(row, observedAt));
      }
    } catch (err) {
      error = err instanceof Error ? err.message : "Jupiter price failed";
      const observedAt = isoNow();
      for (const mint of batch) {
        if (!quotes.has(mint)) quotes.set(mint, unpriced(observedAt));
      }
    }
  }
  return { quotes, error };
}

function toQuote(row: PriceRow | null, observedAt: string): PriceQuote {
  if (!row || typeof row.usdPrice !== "number" || !Number.isFinite(row.usdPrice)) return unpriced(observedAt);
  return {
    usd: row.usdPrice,
    change24h: typeof row.priceChange24h === "number" ? row.priceChange24h : null,
    source: "Jupiter Price API V3",
    observedAt,
    blockId: typeof row.blockId === "number" ? row.blockId : null,
    freshness: "live",
  };
}

function unpriced(observedAt: string): PriceQuote {
  return { usd: null, change24h: null, source: "Jupiter Price API V3", observedAt, blockId: null, freshness: "unpriced" };
}

async function fetchPrices(mints: string[]): Promise<Record<string, PriceRow>> {
  const url = `${PRICE}?ids=${encodeURIComponent(mints.join(","))}`;
  const res = await fetch(url, { signal: AbortSignal.timeout(12_000), headers: { accept: "application/json" } });
  if (!res.ok) throw new Error(`Jupiter Price API V3 HTTP ${res.status}`);
  const json = (await res.json()) as Record<string, PriceRow>;
  if (!json || typeof json !== "object" || Array.isArray(json)) throw new Error("Jupiter Price API V3 returned an unexpected payload");
  return json;
}
