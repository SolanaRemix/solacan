import { RECOGNIZED_MINTS } from "../../lib/solana/known.ts";
import { cached } from "../../lib/solana/rpc.server.ts";
import { getTokenMetas, metaObservedAt, type JupiterToken } from "../metadata/jupiter.ts";
import { getPrices } from "../pricing/jupiter.ts";
import { scoreFromRules } from "../scoring/asset.ts";
import { scorePortfolio } from "../scoring/portfolio.ts";
import { formatUnits, readMints } from "../token/mints.ts";
import type { AssetRecord, PortfolioReport, PriceQuote, TokenMeta } from "../types.ts";
import { asAddress, discoverWallet, WSOL, type HoldingRow } from "../wallet/discover.ts";
import { readWalletIntel } from "../wallet/intelligence.ts";

const MAX_MINTS = 160;
const inflight = new Map<string, Promise<PortfolioReport>>();

export function scanPortfolio(address: string): Promise<PortfolioReport> {
  const key = asAddress(address);
  if (!key) return Promise.resolve(invalid(address));
  const existing = inflight.get(key);
  if (existing) return existing;
  const pending = cached(`portfolio:v2:${key}`, 35_000, () => run(key));
  inflight.set(key, pending);
  void pending.finally(() => {
    if (inflight.get(key) === pending) inflight.delete(key);
  });
  return pending;
}

export async function inspectMint(mint: string, balance?: { raw: string; accounts: number; program: HoldingRow["program"] }): Promise<AssetRecord | { ok: false; error: string }> {
  const key = asAddress(mint);
  if (!key) return { ok: false, error: "That is not a valid mint address." };
  const chain = await readMints([key]);
  const metas = await getTokenMetas([key]);
  const prices = await getPrices([key]);
  const row: HoldingRow = {
    mint: key,
    raw: BigInt(balance?.raw && /^\d+$/.test(balance.raw) ? balance.raw : "0"),
    accounts: balance?.accounts ?? 0,
    program: balance?.program ?? "spl-token",
  };
  return buildAsset(row, chain.get(key) ?? null, metas.tokens.get(key) ?? null, prices.quotes.get(key) ?? null, metas.error ? "unavailable" : metas.tokens.has(key) ? "ok" : "missing", metaObservedAt());
}

async function run(address: string): Promise<PortfolioReport> {
  const checkedAt = new Date().toISOString();
  const discovered = await discoverWallet(address);
  const sources = [...discovered.sources];
  if (discovered.lamports == null && discovered.failedProgram) {
    return {
      ...emptyReport(address, checkedAt),
      ok: false,
      error: "Solana RPC did not return a balance or token accounts.",
      sources,
    };
  }

  const ranked = [...discovered.holdings].sort((a, b) => (a.raw > b.raw ? -1 : 1));
  const selected = ranked.slice(0, MAX_MINTS);
  const skipped = ranked.length - selected.length;
  const mints = selected.map((row) => row.mint);
  const priceIds = [...new Set([WSOL, ...mints])];

  const metaIds = [...new Set([WSOL, ...mints])];
  const [chains, metas, prices] = await Promise.all([
    mints.length ? readMints(mints) : Promise.resolve(new Map()),
    metaIds.length ? getTokenMetas(metaIds) : Promise.resolve({ tokens: new Map<string, JupiterToken>(), error: undefined }),
    getPrices(priceIds),
  ]);
  if (metas.error) sources.push({ name: "Jupiter Token API V2", status: "unavailable", detail: metas.error });
  else sources.push({ name: "Jupiter Token API V2", status: "ok", detail: `${metas.tokens.size} records` });
  if (prices.error) sources.push({ name: "Jupiter Price API V3", status: "unavailable", detail: prices.error });
  else sources.push({ name: "Jupiter Price API V3", status: "ok", detail: `${prices.quotes.size} quotes` });

  const observedAt = metaObservedAt();
  const metaStatus = metas.error ? "unavailable" : "ok";
  const assets: AssetRecord[] = [];
  const solPrice = prices.quotes.get(WSOL) ?? null;
  if ((discovered.lamports ?? 0) > 0) {
    assets.push(nativeAsset(discovered.lamports ?? 0, solPrice, metas.tokens.get(WSOL)?.icon ?? null, observedAt));
  }
  for (const row of selected) {
    const status = metas.error ? "unavailable" : metas.tokens.has(row.mint) ? "ok" : "missing";
    assets.push(buildAsset(row, chains.get(row.mint) ?? null, metas.tokens.get(row.mint) ?? null, prices.quotes.get(row.mint) ?? null, status, observedAt));
  }
  assets.sort((a, b) => (b.valueUsd ?? -1) - (a.valueUsd ?? -1));

  const priced = assets.filter((asset) => asset.valueUsd != null && asset.price.change24h != null && asset.price.freshness === "live");
  const pricedUsd = assets.reduce((sum, asset) => sum + (asset.valueUsd ?? 0), 0);
  const covered = priced.reduce((sum, asset) => sum + (asset.valueUsd ?? 0), 0);
  const changeReliable = pricedUsd > 0 && covered / pricedUsd >= 0.8;
  let changeUsd: number | null = null;
  if (changeReliable) {
    changeUsd = priced.reduce((sum, asset) => {
      const change = asset.price.change24h ?? 0;
      const denom = 1 + change / 100;
      if (!Number.isFinite(denom) || denom === 0) return sum;
      return sum + (asset.valueUsd ?? 0) * (change / 100 / denom);
    }, 0);
  }
  const criticalAlerts = assets.reduce((sum, asset) => sum + asset.alerts.critical, 0);
  const reviewCount = assets.filter((asset) => asset.alerts.critical + asset.alerts.high + asset.alerts.medium > 0 || (asset.score.value != null && asset.score.value < 75) || asset.score.value == null).length;

  let wallet: PortfolioReport["wallet"] = {
    sampleSize: 0,
    failedInSample: 0,
    oldestSampleAt: null,
    newestSampleAt: null,
    ageEstimate: "History was not requested.",
    programsObserved: [],
    programNote: "History UNKNOWN.",
    maliciousExposure: "UNKNOWN",
    concentration: "UNKNOWN",
    ownershipNote: "Not clustered.",
  };
  try {
    wallet = await readWalletIntel(address, assets);
    sources.push({ name: "Wallet history window", status: "ok", detail: `${wallet.sampleSize} signatures` });
  } catch (err) {
    sources.push({ name: "Wallet history window", status: "unavailable", detail: err instanceof Error ? err.message : "failed" });
  }

  const portfolioScore = scorePortfolio(assets);
  return {
    ok: true,
    address,
    checkedAt,
    slot: discovered.slot,
    solLamports: discovered.lamports,
    assets,
    hiddenZeroAccounts: discovered.zeroAccounts,
    analyzedMints: selected.length,
    skippedMints: skipped,
    totals: {
      pricedUsd: assets.some((asset) => asset.valueUsd != null) ? roundUsd(pricedUsd) : null,
      change24hUsd: changeUsd == null ? null : roundUsd(changeUsd),
      change24hPct: changeUsd == null || pricedUsd === 0 ? null : Math.round((changeUsd / (pricedUsd - changeUsd)) * 1000) / 10,
      changeReliable,
      assetCount: assets.length,
      criticalAlerts,
      reviewCount,
    },
    portfolioScore,
    wallet,
    sources,
  };
}

function buildAsset(
  row: HoldingRow,
  chain: Awaited<ReturnType<typeof readMints>> extends Map<string, infer V> ? V | null : null,
  token: JupiterToken | null,
  price: PriceQuote | null,
  metadataStatus: TokenMeta["status"],
  observedAt: string,
): AssetRecord {
  const recognized = Boolean(RECOGNIZED_MINTS[row.mint]);
  const known = RECOGNIZED_MINTS[row.mint];
  const decimals = chain?.decimals ?? (typeof token?.decimals === "number" ? token.decimals : null);
  const supplyUi = chain?.supplyUi ?? null;
  const nft = decimals === 0 && chain?.supplyRaw === "1";
  const icon = safeIcon(token?.icon);
  const name = token?.name || known?.name || (nft ? "Unlisted NFT" : "Unknown token");
  const symbol = token?.symbol || known?.symbol || (nft ? "NFT" : "—");
  const quote = price ?? {
    usd: null,
    change24h: null,
    source: "Jupiter Price API V3",
    observedAt,
    blockId: null,
    freshness: "unpriced" as const,
  };
  const balanceKnown = row.accounts > 0;
  const balanceUi = !balanceKnown || decimals == null ? null : formatUnits(row.raw, decimals);
  const valueUsd = quote.usd != null && balanceUi != null ? roundUsd(Number(balanceUi) * quote.usd) : null;
  const meta: TokenMeta = {
    status: token ? "ok" : metadataStatus,
    source: token ? "Jupiter Token API V2" : recognized ? "SOLSCAN recognized mints" : "Jupiter Token API V2",
    observedAt,
    name: token?.name ?? known?.name ?? null,
    symbol: token?.symbol ?? known?.symbol ?? null,
    icon,
    holderCount: typeof token?.holderCount === "number" ? token.holderCount : null,
    topHoldersPct: typeof token?.audit?.topHoldersPercentage === "number" ? token.audit.topHoldersPercentage : null,
    liquidityUsd: typeof token?.liquidity === "number" ? token.liquidity : null,
    devAddress: token?.dev ?? null,
    devBalancePct: typeof token?.audit?.devBalancePercentage === "number" ? token.audit.devBalancePercentage : null,
    devMints: typeof token?.audit?.devMints === "number" ? token.audit.devMints : null,
    verified: typeof token?.isVerified === "boolean" ? token.isVerified : null,
    organicScore: null,
  };
  const scored = scoreFromRules({
    mint: row.mint,
    kind: nft ? "nft" : "token",
    recognized,
    observedAt,
    onchainOk: Boolean(chain?.ok),
    program: chain?.program ?? row.program,
    mintAuthority: chain?.mintAuthority,
    freezeAuthority: chain?.freezeAuthority,
    extensions: chain?.extensions ?? [],
    holderCount: meta.holderCount,
    topHoldersPct: meta.topHoldersPct,
    devAddress: meta.devAddress,
    devMints: meta.devMints,
    liquidityUsd: meta.liquidityUsd,
    metadataStatus: meta.status === "ok" || recognized ? "ok" : meta.status,
    verifiedByProvider: meta.verified,
    priceChange24h: quote.change24h,
    buyVolume24h: token?.stats24h?.buyVolume ?? null,
    sellVolume24h: token?.stats24h?.sellVolume ?? null,
    organicBuy24h: token?.stats24h?.buyOrganicVolume ?? null,
    organicSell24h: token?.stats24h?.sellOrganicVolume ?? null,
  });
  return {
    network: "solana-mainnet",
    mint: row.mint,
    kind: nft ? "nft" : "token",
    program: chain?.program ?? row.program,
    balanceRaw: row.raw.toString(),
    decimals,
    balanceUi,
    accounts: row.accounts,
    name,
    symbol,
    icon,
    recognized,
    chain,
    metadata: meta,
    price: quote,
    valueUsd: Number.isFinite(valueUsd ?? NaN) ? valueUsd : null,
    score: scored.score,
    findings: scored.findings,
    alerts: countAlerts(scored.findings),
  };
}

function nativeAsset(lamports: number, price: PriceQuote | null, iconRaw: string | null | undefined, observedAt: string): AssetRecord {
  const balanceUi = formatUnits(BigInt(lamports), 9);
  const quote = price ?? { usd: null, change24h: null, source: "Jupiter Price API V3", observedAt, blockId: null, freshness: "unpriced" as const };
  const valueUsd = quote.usd != null ? roundUsd(Number(balanceUi) * quote.usd) : null;
  const icon = safeIcon(iconRaw);
  const scored = scoreFromRules({
    mint: "SOL",
    kind: "native",
    recognized: true,
    observedAt,
    onchainOk: true,
    program: "native",
    mintAuthority: null,
    freezeAuthority: null,
    extensions: [],
    holderCount: null,
    topHoldersPct: null,
    devAddress: null,
    devMints: null,
    liquidityUsd: null,
    metadataStatus: "ok",
    verifiedByProvider: true,
    priceChange24h: quote.change24h,
    buyVolume24h: null,
    sellVolume24h: null,
    organicBuy24h: null,
    organicSell24h: null,
  });
  return {
    network: "solana-mainnet",
    mint: "SOL",
    kind: "native",
    program: "native",
    balanceRaw: String(lamports),
    decimals: 9,
    balanceUi,
    accounts: 1,
    name: "Solana",
    symbol: "SOL",
    icon,
    recognized: true,
    chain: null,
    metadata: {
      status: "ok",
      source: "Native asset",
      observedAt,
      name: "Solana",
      symbol: "SOL",
      icon,
      holderCount: null,
      topHoldersPct: null,
      liquidityUsd: null,
      devAddress: null,
      devBalancePct: null,
      devMints: null,
      verified: true,
      organicScore: null,
    },
    price: quote,
    valueUsd,
    score: scored.score,
    findings: scored.findings,
    alerts: countAlerts(scored.findings),
  };
}

function countAlerts(findings: AssetRecord["findings"]): AssetRecord["alerts"] {
  const alerts = { critical: 0, high: 0, medium: 0, low: 0, info: 0 };
  for (const row of findings) {
    if (row.severity === "CRITICAL") alerts.critical += 1;
    else if (row.severity === "HIGH") alerts.high += 1;
    else if (row.severity === "MEDIUM") alerts.medium += 1;
    else if (row.severity === "LOW") alerts.low += 1;
    else alerts.info += 1;
  }
  return alerts;
}

function safeIcon(value: unknown) {
  if (typeof value !== "string" || !value.startsWith("https://")) return null;
  try {
    const url = new URL(value);
    if (url.username || url.password) return null;
    return url.toString();
  } catch {
    return null;
  }
}

function roundUsd(value: number) {
  if (!Number.isFinite(value)) return null;
  if (Math.abs(value) >= 100) return Math.round(value * 100) / 100;
  return Math.round(value * 10_000) / 10_000;
}

function invalid(address: string): PortfolioReport {
  return { ...emptyReport(address, new Date().toISOString()), ok: false, error: "That is not a valid Solana address." };
}

function emptyReport(address: string, checkedAt: string): PortfolioReport {
  return {
    ok: false,
    address,
    checkedAt,
    slot: null,
    solLamports: null,
    assets: [],
    hiddenZeroAccounts: 0,
    analyzedMints: 0,
    skippedMints: 0,
    totals: {
      pricedUsd: null,
      change24hUsd: null,
      change24hPct: null,
      changeReliable: false,
      assetCount: 0,
      criticalAlerts: 0,
      reviewCount: 0,
    },
    portfolioScore: scorePortfolio([]),
    wallet: {
      sampleSize: 0,
      failedInSample: 0,
      oldestSampleAt: null,
      newestSampleAt: null,
      ageEstimate: "UNKNOWN",
      programsObserved: [],
      programNote: "UNKNOWN",
      maliciousExposure: "UNKNOWN",
      concentration: "UNKNOWN",
      ownershipNote: "UNKNOWN",
    },
    sources: [],
  };
}
