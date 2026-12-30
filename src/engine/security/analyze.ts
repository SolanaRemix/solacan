import { DENYLIST_MINTS, DENYLIST_WALLETS } from "../../lib/solana/known.ts";
import type { Finding, SeverityBand } from "../types.ts";

export type RuleInput = {
  mint: string;
  kind: "native" | "token" | "nft";
  recognized: boolean;
  observedAt: string;
  onchainOk: boolean;
  program: "spl-token" | "token-2022" | "native" | "unknown";
  mintAuthority: string | null | undefined;
  freezeAuthority: string | null | undefined;
  extensions: { name: string; summary: string; concern: "none" | "watch" | "high" }[];
  holderCount: number | null;
  topHoldersPct: number | null;
  devAddress: string | null;
  devMints: number | null;
  liquidityUsd: number | null;
  metadataStatus: "ok" | "missing" | "unavailable";
  verifiedByProvider: boolean | null;
  priceChange24h: number | null;
  buyVolume24h: number | null;
  sellVolume24h: number | null;
  organicBuy24h: number | null;
  organicSell24h: number | null;
};

const AUTHORITY = "Token authority";
const EXTENSIONS = "Token extensions";
const HOLDERS = "Holder concentration";
const LIQUIDITY = "Liquidity";
const METADATA = "Metadata";
const DEVELOPER = "Creator history";
const BEHAVIOR = "Trading behavior";
const THREAT = "Threat list";

function finding(
  partial: Omit<Finding, "confidence"> & { confidence?: number },
): Finding {
  return { confidence: partial.confidence ?? 0.8, ...partial };
}

export function analyzeAsset(input: RuleInput): Finding[] {
  if (input.kind === "native") return nativeFindings(input);
  const out: Finding[] = [];
  const listed = DENYLIST_MINTS.includes(input.mint) || (input.devAddress ? DENYLIST_WALLETS.includes(input.devAddress) : false);
  if (listed) {
    out.push(
      finding({
        id: "threat-denylist",
        mint: input.mint,
        category: THREAT,
        severity: "CRITICAL",
        confidence: 0.95,
        evidence: "This mint or the reported developer address is on SOLSCAN's sourced denylist.",
        source: "SOLSCAN denylist",
        observedAt: input.observedAt,
        action: "Treat the position as hostile until you verify it out of band. Do not rely on the rest of the score.",
        impact: -100,
      }),
    );
  }

  if (!input.onchainOk) {
    out.push(
      finding({
        id: "chain-unread",
        mint: input.mint,
        category: AUTHORITY,
        severity: "INFORMATIONAL",
        confidence: 0.4,
        evidence: "The mint account was not read at finalized commitment. Authorities and extensions are UNKNOWN, not safe.",
        source: "Solana RPC",
        observedAt: input.observedAt,
        action: "Retry the scan before treating this asset as reviewed.",
        impact: 0,
      }),
    );
    return out.concat(marketFindings(input));
  }

  const mintOn = Boolean(input.mintAuthority);
  const freezeOn = Boolean(input.freezeAuthority);
  if (input.recognized && (mintOn || freezeOn)) {
    out.push(
      finding({
        id: "authority-issuer",
        mint: input.mint,
        category: AUTHORITY,
        severity: "INFORMATIONAL",
        confidence: 0.9,
        evidence: `Issuer authorities are still set (mint ${mintOn ? "active" : "revoked"}, freeze ${freezeOn ? "active" : "revoked"}). This asset is on the embedded recognized list, so the authority is expected and is not treated as a rug signal.`,
        source: "Solana RPC getMultipleAccounts, finalized",
        observedAt: input.observedAt,
        action: "Confirm you hold the canonical mint, not a look-alike symbol.",
        impact: -8,
      }),
    );
  } else {
    if (mintOn) {
      out.push(
        finding({
          id: "mint-authority-active",
          mint: input.mint,
          category: AUTHORITY,
          severity: "HIGH",
          confidence: 0.95,
          evidence: `Mint authority is active: ${input.mintAuthority}. New supply can still be created.`,
          source: "Solana RPC getMultipleAccounts, finalized",
          observedAt: input.observedAt,
          action: "Do not treat supply as fixed.",
          impact: -38,
        }),
      );
    }
    if (freezeOn) {
      out.push(
        finding({
          id: "freeze-authority-active",
          mint: input.mint,
          category: AUTHORITY,
          severity: "HIGH",
          confidence: 0.95,
          evidence: `Freeze authority is active: ${input.freezeAuthority}. The holder can freeze token accounts.`,
          source: "Solana RPC getMultipleAccounts, finalized",
          observedAt: input.observedAt,
          action: "Assume transfers can be frozen.",
          impact: -28,
        }),
      );
    }
  }

  for (const ext of input.extensions) {
    if (ext.concern === "none") continue;
    const severity: SeverityBand = ext.concern === "high" ? "HIGH" : "LOW";
    out.push(
      finding({
        id: `ext-${ext.name}`,
        mint: input.mint,
        category: EXTENSIONS,
        severity,
        confidence: 0.9,
        evidence: ext.summary,
        source: "Solana RPC parsed Token-2022 extensions",
        observedAt: input.observedAt,
        action: "Read the extension before sending or selling this asset.",
        impact: ext.concern === "high" ? -32 : -14,
      }),
    );
  }

  if (input.topHoldersPct == null) {
    out.push(
      finding({
        id: "holders-unknown",
        mint: input.mint,
        category: HOLDERS,
        severity: "INFORMATIONAL",
        confidence: 0.45,
        evidence: "Holder concentration was not returned. Missing holder data is UNKNOWN, not a dispersed holder base.",
        source: "Jupiter Token API V2",
        observedAt: input.observedAt,
        action: "Open the full token investigation before sizing a position.",
        impact: 0,
      }),
    );
  } else if (input.topHoldersPct >= 80) {
    out.push(
      finding({
        id: "holders-extreme",
        mint: input.mint,
        category: HOLDERS,
        severity: "HIGH",
        confidence: 0.7,
        evidence: `Reported top-holder share is ${input.topHoldersPct.toFixed(1)}%${input.holderCount != null ? ` across about ${input.holderCount.toLocaleString()} holders` : ""}. Pools can sit inside this figure. It is not proof of one owner.`,
        source: "Jupiter Token API V2 audit.topHoldersPercentage",
        observedAt: input.observedAt,
        action: "Treat exit liquidity as fragile.",
        impact: -40,
      }),
    );
  } else if (input.topHoldersPct >= 60) {
    out.push(
      finding({
        id: "holders-high",
        mint: input.mint,
        category: HOLDERS,
        severity: "MEDIUM",
        confidence: 0.65,
        evidence: `Reported top-holder share is ${input.topHoldersPct.toFixed(1)}%. This can include liquidity pools.`,
        source: "Jupiter Token API V2 audit.topHoldersPercentage",
        observedAt: input.observedAt,
        action: "Check who the largest accounts are before trusting depth.",
        impact: -22,
      }),
    );
  }

  if (input.metadataStatus === "unavailable") {
    out.push(
      finding({
        id: "meta-unavailable",
        mint: input.mint,
        category: METADATA,
        severity: "INFORMATIONAL",
        confidence: 0.4,
        evidence: "Jupiter Token API did not answer for this mint. Name and icon were not verified.",
        source: "Jupiter Token API V2",
        observedAt: input.observedAt,
        action: "Do not fill the name in from a symbol you typed.",
        impact: 0,
      }),
    );
  } else if (input.metadataStatus === "missing" && !input.recognized) {
    out.push(
      finding({
        id: "meta-missing",
        mint: input.mint,
        category: METADATA,
        severity: "LOW",
        confidence: 0.75,
        evidence: "No Jupiter token record exists for this mint. The icon and name are unknown. Unlisted is not the same as a confirmed scam.",
        source: "Jupiter Token API V2",
        observedAt: input.observedAt,
        action: "Identify the asset by mint address only.",
        impact: -16,
      }),
    );
  }

  if (
    input.devMints != null &&
    input.devMints >= 25 &&
    input.verifiedByProvider !== true &&
    !input.recognized &&
    (input.liquidityUsd ?? 0) < 50_000
  ) {
    out.push(
      finding({
        id: "creator-repeat",
        mint: input.mint,
        category: DEVELOPER,
        severity: "MEDIUM",
        confidence: 0.55,
        evidence: `Jupiter reports the developer address ${input.devAddress ?? "unknown"} on ${input.devMints} mints, and this token is unverified with liquidity ${input.liquidityUsd == null ? "unknown" : `$${Math.round(input.liquidityUsd).toLocaleString()}`}. Repeat deployment is a history signal, not proof of fraud.`,
        source: "Jupiter Token API V2 audit.devMints",
        observedAt: input.observedAt,
        action: "Review the developer address before adding size.",
        impact: -24,
      }),
    );
  }

  if (input.liquidityUsd == null) {
    out.push(
      finding({
        id: "liquidity-unknown",
        mint: input.mint,
        category: LIQUIDITY,
        severity: "INFORMATIONAL",
        confidence: 0.45,
        evidence: "No liquidity figure was returned. That is unverified liquidity, not a measured pool.",
        source: "Jupiter Token API V2",
        observedAt: input.observedAt,
        action: "Do not assume you can sell this size.",
        impact: 0,
      }),
    );
  } else if (!input.recognized && input.liquidityUsd < 10_000) {
    out.push(
      finding({
        id: "liquidity-low",
        mint: input.mint,
        category: LIQUIDITY,
        severity: input.liquidityUsd < 1_000 ? "MEDIUM" : "LOW",
        confidence: 0.7,
        evidence: `Reported aggregated liquidity is $${Math.round(input.liquidityUsd).toLocaleString()}. This is a market estimate, not an executable quote.`,
        source: "Jupiter Token API V2 liquidity",
        observedAt: input.observedAt,
        action: "Size any sale below the displayed depth.",
        impact: input.liquidityUsd < 1_000 ? -28 : -14,
      }),
    );
  }

  const thin = input.liquidityUsd != null && input.liquidityUsd < 2_000;
  const concentrated = (input.topHoldersPct ?? 0) >= 70;
  if (!input.recognized && mintOn && freezeOn && (thin || concentrated)) {
    out.push(
      finding({
        id: "rug-pattern",
        mint: input.mint,
        category: BEHAVIOR,
        severity: "HIGH",
        confidence: 0.6,
        evidence: `Possible rug-pull pattern: mint and freeze authorities are both active, and ${thin ? "reported liquidity is under $2,000" : "reported top-holder share is at least 70%"}. This is a pattern match, not a confirmed rug.`,
        source: "SOLSCAN rules on RPC authorities and Jupiter market fields",
        observedAt: input.observedAt,
        action: "Do not treat the token as exit-ready.",
        impact: -36,
      }),
    );
  }

  const buy = input.buyVolume24h;
  const sell = input.sellVolume24h;
  const organic = (input.organicBuy24h ?? 0) + (input.organicSell24h ?? 0);
  const printed = (buy ?? 0) + (sell ?? 0);
  if (buy != null && sell != null && printed > 25_000 && (input.liquidityUsd ?? Infinity) < 250_000 && organic / printed < 0.1) {
    out.push(
      finding({
        id: "wash-pattern",
        mint: input.mint,
        category: BEHAVIOR,
        severity: "MEDIUM",
        confidence: 0.5,
        evidence: `24h printed volume is $${Math.round(printed).toLocaleString()} while organic volume is $${Math.round(organic).toLocaleString()} (${((organic / printed) * 100).toFixed(1)}%). Symmetric inorganic volume can be wash trading or a reporting artifact. It is not proof.`,
        source: "Jupiter Token API V2 stats24h",
        observedAt: input.observedAt,
        action: "Discount the volume when judging demand.",
        impact: -18,
      }),
    );
  } else if (input.priceChange24h != null && Math.abs(input.priceChange24h) >= 60 && (input.liquidityUsd ?? 0) < 25_000) {
    out.push(
      finding({
        id: "abnormal-move",
        mint: input.mint,
        category: BEHAVIOR,
        severity: "MEDIUM",
        confidence: 0.55,
        evidence: `Price change over 24h is ${input.priceChange24h.toFixed(1)}% with reported liquidity under $25,000. A large move on thin liquidity is abnormal; it is not by itself manipulation.`,
        source: "Jupiter Price API V3 priceChange24h",
        observedAt: input.observedAt,
        action: "Recheck the price before acting. The figure is not an executable quote.",
        impact: -16,
      }),
    );
  }

  if (input.kind === "nft") {
    out.push(
      finding({
        id: "nft-unpriced-floor",
        mint: input.mint,
        category: LIQUIDITY,
        severity: "INFORMATIONAL",
        confidence: 0.9,
        evidence: "Supply and decimals match a 1-of-1. SOLSCAN does not invent an NFT floor. Value stays unpriced unless Jupiter returned a token price.",
        source: "Solana RPC mint supply",
        observedAt: input.observedAt,
        action: "Use a marketplace you trust if you need a floor. Do not read a missing price as zero.",
        impact: 0,
      }),
    );
  }

  return out.concat(marketFindings(input)).filter((row, index, all) => all.findIndex((item) => item.id === row.id) === index);
}

function marketFindings(input: RuleInput): Finding[] {
  if (input.priceChange24h == null && input.metadataStatus === "missing") return [];
  return [];
}

function nativeFindings(input: RuleInput): Finding[] {
  return [
    finding({
      id: "native-sol",
      mint: input.mint,
      category: AUTHORITY,
      severity: "INFORMATIONAL",
      confidence: 0.99,
      evidence: "Native SOL is the network asset. It has no mint authority and no freeze authority.",
      source: "Solana RPC getBalance, finalized",
      observedAt: input.observedAt,
      action: "Keep a fee reserve. This score does not cover tokens sitting next to it.",
      impact: 0,
    }),
  ];
}

export const CATEGORY_LABELS = [AUTHORITY, EXTENSIONS, HOLDERS, LIQUIDITY, METADATA, DEVELOPER, BEHAVIOR, THREAT] as const;
