const ENDPOINTS = ["https://api.mainnet-beta.solana.com", "https://solana-rpc.publicnode.com"];

const cache = new Map<string, { at: number; data: unknown }>();

export function cached<T>(key: string, ttlMs: number, fn: () => Promise<T>): Promise<T> {
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < ttlMs) return Promise.resolve(hit.data as T);
  return fn().then((data) => {
    cache.set(key, { at: Date.now(), data });
    if (cache.size > 180) {
      const first = cache.keys().next().value;
      if (first) cache.delete(first);
    }
    return data;
  });
}

export async function rpc<T>(
  method: string,
  params: unknown[],
  timeoutMs = 12_000,
): Promise<{ result: T; endpoint: string }> {
  const errors: string[] = [];
  for (const endpoint of ENDPOINTS) {
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
        signal: AbortSignal.timeout(timeoutMs),
      });
      const json = (await res.json()) as { result?: T; error?: { message?: string } };
      if (json.error || !res.ok) {
        errors.push(`${new URL(endpoint).host}: ${json.error?.message ?? `HTTP ${res.status}`}`);
        continue;
      }
      return { result: json.result as T, endpoint };
    } catch (err) {
      errors.push(`${new URL(endpoint).host}: ${err instanceof Error ? err.message : "failed"}`);
    }
  }
  throw new Error(errors.join(" | ") || "All Solana RPC endpoints failed");
}

export type AccountInfo = {
  lamports: number;
  owner: string;
  executable: boolean;
  data:
    | { program?: string; parsed?: { type?: string; info?: Record<string, unknown> }; space?: number }
    | [string, string];
};

export async function getAccountInfo(address: string, encoding: "jsonParsed" | "base64" = "jsonParsed") {
  const { result, endpoint } = await rpc<{ context?: { slot?: number }; value: (AccountInfo & { data: unknown }) | null }>(
    "getAccountInfo",
    [address, { encoding }],
  );
  return { slot: result.context?.slot ?? null, value: result.value, endpoint };
}

export async function getMultipleAccounts(addresses: string[], encoding: "jsonParsed" | "base64" = "jsonParsed") {
  if (!addresses.length) return { slot: null as number | null, value: [] as (AccountInfo | null)[], endpoint: null as string | null };
  const { result, endpoint } = await rpc<{ context?: { slot?: number }; value: (AccountInfo | null)[] }>(
    "getMultipleAccounts",
    [addresses, { encoding }],
  );
  return { slot: result.context?.slot ?? null, value: result.value, endpoint };
}

export async function getBalance(address: string) {
  const { result, endpoint } = await rpc<{ context?: { slot?: number }; value: number }>("getBalance", [address]);
  return { lamports: result.value, slot: result.context?.slot ?? null, endpoint };
}

export async function getSignatures(address: string, limit: number) {
  const { result, endpoint } = await rpc<
    { signature: string; slot: number; blockTime: number | null; err: unknown; memo: string | null }[]
  >("getSignaturesForAddress", [address, { limit }]);
  return { rows: result ?? [], endpoint };
}

export async function getTokenSupply(mint: string) {
  const { result, endpoint } = await rpc<{
    value: { amount: string; decimals: number; uiAmountString?: string };
  }>("getTokenSupply", [mint]);
  return { ...result.value, endpoint };
}

export function isoNow() {
  return new Date().toISOString();
}

export function isHttpsPublic(raw: string): URL | null {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }
  if (url.protocol !== "https:") return null;
  const host = url.hostname.toLowerCase();
  if (host === "localhost" || host.endsWith(".local") || host.endsWith(".internal") || host.endsWith(".localhost")) {
    return null;
  }
  if (host.includes(":")) return null;
  const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(host);
  if (m) {
    const a = Number(m[1]);
    const b = Number(m[2]);
    const priv =
      a === 0 ||
      a === 10 ||
      a === 127 ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      a >= 224;
    if (priv) return null;
  }
  return url;
}
