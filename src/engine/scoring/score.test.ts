import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { AssetRecord } from "../types.ts";
import { scoreFromRules } from "./asset.ts";
import { scorePortfolio } from "./portfolio.ts";

const now = "2026-12-30T00:00:00.000Z";

function base(over: Partial<Parameters<typeof scoreFromRules>[0]> = {}) {
  return scoreFromRules({
    mint: "Mint111111111111111111111111111111111111111",
    kind: "token",
    recognized: false,
    observedAt: now,
    onchainOk: true,
    program: "spl-token",
    mintAuthority: null,
    freezeAuthority: null,
    extensions: [],
    holderCount: 1000,
    topHoldersPct: 20,
    devAddress: null,
    devMints: 1,
    liquidityUsd: 250_000,
    metadataStatus: "ok",
    verifiedByProvider: true,
    priceChange24h: 1,
    buyVolume24h: 10_000,
    sellVolume24h: 9_000,
    organicBuy24h: 4_000,
    organicSell24h: 4_000,
    ...over,
  });
}

function asset(partial: Pick<AssetRecord, "symbol" | "valueUsd" | "score"> & { critical?: boolean }): AssetRecord {
  return {
    network: "solana-mainnet",
    mint: partial.symbol,
    kind: "token",
    program: "spl-token",
    balanceRaw: "1",
    decimals: 6,
    balanceUi: "1",
    accounts: 1,
    name: partial.symbol,
    symbol: partial.symbol,
    icon: null,
    recognized: false,
    chain: null,
    metadata: {
      status: "ok",
      source: "test",
      observedAt: now,
      name: partial.symbol,
      symbol: partial.symbol,
      icon: null,
      holderCount: null,
      topHoldersPct: null,
      liquidityUsd: null,
      devAddress: null,
      devBalancePct: null,
      devMints: null,
      verified: null,
      organicScore: null,
    },
    price: { usd: partial.valueUsd, change24h: null, source: "test", observedAt: now, blockId: null, freshness: partial.valueUsd == null ? "unpriced" : "live" },
    valueUsd: partial.valueUsd,
    score: partial.score,
    findings: [],
    alerts: { critical: partial.critical ? 1 : 0, high: 0, medium: 0, low: 0, info: 0 },
  };
}

describe("SOLSCAN asset score", () => {
  it("does not treat revoked authorities and real liquidity as incomplete", () => {
    const { score, findings } = base();
    assert.equal(score.classification, "Low detected risk");
    assert.ok((score.value ?? 0) >= 90);
    assert.equal(findings.some((row) => row.id === "mint-authority-active"), false);
    assert.equal(findings.some((row) => /organic score/i.test(row.evidence)), false);
  });

  it("penalizes an active mint authority with evidence", () => {
    const clean = base();
    const dirty = base({ mintAuthority: "Auth111111111111111111111111111111111111111" });
    assert.ok((dirty.score.value ?? 100) < (clean.score.value ?? 0));
    const hit = dirty.findings.find((row) => row.id === "mint-authority-active");
    assert.ok(hit);
    assert.equal(hit?.severity, "HIGH");
    assert.match(hit?.evidence ?? "", /Auth111/);
  });

  it("keeps missing holder data unknown instead of safe", () => {
    const { score } = base({ topHoldersPct: null, holderCount: null });
    const holders = score.breakdown.find((row) => row.label === "Holder concentration");
    assert.equal(holders?.status, "unknown");
    assert.equal(holders?.score, null);
  });

  it("does not call a recognized issuer authority a rug", () => {
    const { findings } = base({
      recognized: true,
      mint: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
      mintAuthority: "Circle",
      freezeAuthority: "Circle",
    });
    assert.equal(findings.some((row) => row.id === "rug-pattern"), false);
    assert.equal(findings.some((row) => row.id === "authority-issuer"), true);
  });

  it("withholds a score when the mint account was not read", () => {
    const { score } = base({ onchainOk: false });
    assert.equal(score.value, null);
    assert.equal(score.classification, "Incomplete");
  });
});

describe("SOLSCAN portfolio score", () => {
  it("is not the arithmetic mean", () => {
    const low = asset({
      symbol: "DUST",
      valueUsd: 1,
      score: { value: 10, classification: "Critical risk", confidence: 0.8, coverage: 1, breakdown: [] },
    });
    const high = asset({
      symbol: "USDC",
      valueUsd: 10_000,
      score: { value: 96, classification: "Low detected risk", confidence: 0.9, coverage: 1, breakdown: [] },
    });
    const report = scorePortfolio([low, high]);
    assert.equal(report.status, "scored");
    assert.ok((report.value ?? 0) > 90);
    assert.ok((report.value ?? 0) > (10 + 96) / 2);
  });

  it("returns incomplete when nothing is priced", () => {
    const row = asset({
      symbol: "XYZ",
      valueUsd: null,
      score: { value: 80, classification: "Moderate-low risk", confidence: 0.5, coverage: 0.5, breakdown: [] },
    });
    const report = scorePortfolio([row]);
    assert.equal(report.status, "incomplete");
    assert.equal(report.value, null);
    assert.match(report.classification, /INCOMPLETE/);
  });

  it("does not let one critical dust token erase a large clean balance", () => {
    const dust = asset({
      symbol: "BAD",
      valueUsd: 2,
      critical: true,
      score: { value: 0, classification: "Critical risk", confidence: 0.9, coverage: 1, breakdown: [] },
    });
    const core = asset({
      symbol: "SOL",
      valueUsd: 5_000,
      score: { value: 98, classification: "Low detected risk", confidence: 0.9, coverage: 1, breakdown: [] },
    });
    const report = scorePortfolio([dust, core]);
    assert.ok((report.value ?? 0) > 70);
    assert.match(report.components.find((row) => row.id === "critical")?.detail ?? "", /1 asset/);
  });
});
