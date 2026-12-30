import { DENYLIST_MINTS, DENYLIST_WALLETS, SCORE_DISCLAIMER } from "./known";
import type {
  CategoryScore,
  Indicator,
  MintCore,
  NftVerdict,
  RiskCategory,
  ScoreInput,
  ScoreReport,
  Severity,
} from "./types";

const LABELS: Record<RiskCategory, string> = {
  contract: "Contract risk",
  authority: "Authority risk",
  liquidity: "Liquidity risk",
  holders: "Holder concentration risk",
  developer: "Developer risk",
  walletHistory: "Wallet history risk",
  trading: "Trading manipulation risk",
  metadata: "Metadata risk",
  threat: "Threat intelligence risk",
};

const WEIGHTS: Record<RiskCategory, number> = {
  authority: 0.2,
  contract: 0.12,
  holders: 0.18,
  liquidity: 0.16,
  metadata: 0.08,
  developer: 0.1,
  walletHistory: 0.06,
  trading: 0.05,
  threat: 0.05,
};

function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n));
}

function classification(value: number) {
  if (value >= 90) return "Low detected risk";
  if (value >= 75) return "Moderate-low risk";
  if (value >= 50) return "Elevated risk";
  if (value >= 25) return "High risk";
  return "Critical risk";
}

export function scoreToken(input: ScoreInput): ScoreReport {
  const checkedAt =
    input.core?.checkedAt ??
    input.intel?.checkedAt ??
    input.market?.checkedAt ??
    new Date().toISOString();
  const indicators: Indicator[] = [];
  const known = new Set<RiskCategory>();

  const add = (partial: Omit<Indicator, "checkedAt"> & { checkedAt?: string }) => {
    indicators.push({ ...partial, checkedAt: partial.checkedAt ?? checkedAt });
    if (partial.severity !== "unknown") known.add(partial.category);
  };

  const core = input.core;
  if (!core?.ok) {
    return {
      status: "insufficient",
      value: null,
      classification: "Insufficient evidence",
      confidence: 0,
      disclaimer: SCORE_DISCLAIMER,
      categories: (Object.keys(LABELS) as RiskCategory[]).map((id) => ({
        id,
        label: LABELS[id],
        status: "unknown",
        score: null,
      })),
      indicators: [
        {
          id: "core-missing",
          category: "contract",
          title: "Mint account was not read",
          detection: "No on-chain mint account was available.",
          evidence: core?.error ?? "The token core request did not succeed.",
          severity: "unknown",
          confidence: 0,
          source: "Solana RPC",
          checkedAt,
          action: "Retry the scan. Do not treat this mint as safe.",
          impact: 0,
        },
      ],
    };
  }

  const recognized = core.recognized;
  const authDamp = recognized ? 0 : 1;

  if (core.program === "spl-token") {
    add({
      id: "program-spl",
      category: "contract",
      title: "Standard Token program",
      detection: "Mint is owned by the SPL Token program.",
      evidence: core.programId ?? "Tokenkeg…",
      severity: "info",
      confidence: 0.95,
      source: "Solana RPC getAccountInfo",
      action: "No extension-related action from the program id alone.",
      impact: 0,
    });
  } else if (core.program === "token-2022") {
    add({
      id: "program-2022",
      category: "contract",
      title: "Token-2022 program",
      detection: "Mint uses Token Extensions. Extensions can restrict transfers.",
      evidence: core.programId ?? "Tokenz…",
      severity: "low",
      confidence: 0.95,
      source: "Solana RPC getAccountInfo",
      action: "Read each extension below before interacting.",
      impact: -4,
    });
  } else {
    add({
      id: "program-unknown",
      category: "contract",
      title: "Unexpected program owner",
      detection: "Account owner is not a known token program.",
      evidence: core.programId ?? "unknown",
      severity: "high",
      confidence: 0.8,
      source: "Solana RPC getAccountInfo",
      action: "Do not treat this address as a standard SPL mint.",
      impact: -20,
    });
  }

  for (const ext of core.extensions) {
    const severity: Severity = ext.concern === "high" ? "high" : ext.concern === "watch" ? "moderate" : "info";
    const impact = ext.concern === "high" ? -22 : ext.concern === "watch" ? -10 : 0;
    add({
      id: `ext-${ext.name}`,
      category: "contract",
      title: `Extension: ${ext.name}`,
      detection: ext.summary,
      evidence: ext.summary,
      severity,
      confidence: 0.9,
      source: "Solana RPC parsed mint extensions",
      action:
        ext.concern === "none"
          ? "Noted. No extra restriction was classified."
          : "Review whether this extension can freeze, tax, or seize transfers.",
      impact,
    });
  }

  if (core.mintAuthority === undefined) {
    add({
      id: "mint-auth-unknown",
      category: "authority",
      title: "Mint authority unknown",
      detection: "The RPC payload did not include mint authority.",
      evidence: "Field missing.",
      severity: "unknown",
      confidence: 0,
      source: "Solana RPC",
      action: "Do not assume minting is disabled.",
      impact: 0,
    });
  } else if (core.mintAuthority) {
    add({
      id: "mint-auth-active",
      category: "authority",
      title: recognized ? "Issuer mint authority present" : "Mint authority is active",
      detection: recognized
        ? `${recognized.issuer} can still change supply. That is expected for this recognized asset and is still a real power.`
        : "An authority can mint additional supply.",
      evidence: core.mintAuthority,
      severity: recognized ? "info" : "high",
      confidence: 0.95,
      source: "Solana RPC parsed mint",
      action: recognized
        ? "Confirm you intend to hold an issuer-controlled asset."
        : "Treat active mint authority as a supply-inflation risk.",
      impact: -18 * authDamp,
    });
  } else {
    add({
      id: "mint-auth-revoked",
      category: "authority",
      title: "Mint authority revoked",
      detection: "No mint authority is set. Further minting from this field is not possible.",
      evidence: "mintAuthority = null",
      severity: "info",
      confidence: 0.95,
      source: "Solana RPC parsed mint",
      action: "This does not rule out other risks.",
      impact: 0,
    });
  }

  if (core.freezeAuthority === undefined) {
    add({
      id: "freeze-unknown",
      category: "authority",
      title: "Freeze authority unknown",
      detection: "Freeze authority was not in the payload.",
      evidence: "Field missing.",
      severity: "unknown",
      confidence: 0,
      source: "Solana RPC",
      action: "Do not assume accounts cannot be frozen.",
      impact: 0,
    });
  } else if (core.freezeAuthority) {
    add({
      id: "freeze-active",
      category: "authority",
      title: recognized ? "Issuer freeze authority present" : "Freeze authority is active",
      detection: recognized
        ? `${recognized.issuer} can freeze token accounts. Expected for this asset, still a real control.`
        : "An authority can freeze holder accounts.",
      evidence: core.freezeAuthority,
      severity: recognized ? "info" : "critical",
      confidence: 0.95,
      source: "Solana RPC parsed mint",
      action: recognized
        ? "Understand the issuer's freeze policy."
        : "A freeze authority on an unrecognized token is a high-risk control.",
      impact: recognized ? 0 : -24,
    });
  } else {
    add({
      id: "freeze-revoked",
      category: "authority",
      title: "Freeze authority revoked",
      detection: "No freeze authority is set.",
      evidence: "freezeAuthority = null",
      severity: "info",
      confidence: 0.95,
      source: "Solana RPC parsed mint",
      action: "Holders still face other risks.",
      impact: 0,
    });
  }

  if (
    input.intel?.ok &&
    core.mintAuthority !== undefined &&
    input.intel.mintAuthority !== undefined &&
    (core.mintAuthority ?? null) !== (input.intel.mintAuthority ?? null)
  ) {
    add({
      id: "auth-mismatch",
      category: "authority",
      title: "Authority sources disagree",
      detection: "RPC mint authority and the RugCheck report do not match.",
      evidence: `RPC ${core.mintAuthority ?? "null"} vs RugCheck ${input.intel.mintAuthority ?? "null"}`,
      severity: "high",
      confidence: 0.6,
      source: "Solana RPC + RugCheck",
      action: "Trust the direct RPC read first and re-scan before acting.",
      impact: -8,
    });
  }

  const meta = core.metadata;
  if (meta.status === "ok") {
    known.add("metadata");
    if (meta.mutable === true) {
      add({
        id: "meta-mutable",
        category: "metadata",
        title: "Metadata is mutable",
        detection: "Update authority can change name, symbol, or URI.",
        evidence: `update authority ${meta.updateAuthority ?? "present"}`,
        severity: "moderate",
        confidence: 0.9,
        source: meta.source ?? "Metaplex metadata",
        action: "Re-check name and image before trusting branding.",
        impact: -6,
      });
    } else if (meta.mutable === false) {
      add({
        id: "meta-immutable",
        category: "metadata",
        title: "Metadata marked immutable",
        detection: "On-chain mutable flag is false.",
        evidence: "isMutable = false",
        severity: "info",
        confidence: 0.85,
        source: meta.source ?? "Metaplex metadata",
        action: "Immutability does not prove the artwork was honest at mint time.",
        impact: 0,
      });
    } else {
      add({
        id: "meta-mut-unknown",
        category: "metadata",
        title: "Mutability unknown",
        detection: "Name was read but the mutable flag was not.",
        evidence: meta.error ?? "Flag absent.",
        severity: "unknown",
        confidence: 0.4,
        source: meta.source ?? "Metadata",
        action: "Do not assume branding is frozen.",
        impact: 0,
      });
    }
  } else if (meta.status === "missing") {
    known.add("metadata");
    add({
      id: "meta-missing",
      category: "metadata",
      title: "No Metaplex metadata account",
      detection: "The metadata PDA does not exist. Name and image are UNKNOWN.",
      evidence: "Account not found.",
      severity: "moderate",
      confidence: 0.8,
      source: "Solana RPC metadata PDA",
      action: "Do not trust an off-chain name that we could not bind to this mint.",
      impact: recognized ? 0 : -6,
    });
  } else {
    add({
      id: "meta-unavailable",
      category: "metadata",
      title: "Metadata unavailable",
      detection: "Metadata could not be parsed or fetched.",
      evidence: meta.error ?? meta.status,
      severity: "unknown",
      confidence: 0,
      source: "Solana RPC",
      action: "Missing metadata is not the same as safe metadata.",
      impact: 0,
    });
  }

  if (!input.intel || !input.intel.ok) {
    add({
      id: "holders-unknown",
      category: "holders",
      title: "Holder distribution unknown",
      detection: "Largest-holder data was not retrieved.",
      evidence: input.intel?.error ?? "Holder provider did not return a report.",
      severity: "unknown",
      confidence: 0,
      source: "RugCheck / RPC",
      action: "Do not assume supply is widely held.",
      impact: 0,
    });
  } else {
    const top1 = input.intel.top1Pct;
    const top10 = input.intel.top10Pct;
    if (top1 == null) {
      add({
        id: "holders-empty",
        category: "holders",
        title: "Holder percentages unavailable",
        detection: "The report returned without usable percentages.",
        evidence: `totalHolders=${input.intel.totalHolders ?? "unknown"}`,
        severity: "unknown",
        confidence: 0.3,
        source: input.intel.source,
        action: "Concentration is UNKNOWN.",
        impact: 0,
      });
    } else {
      let impact = 0;
      let severity: Severity = "info";
      if (!recognized) {
        if (top1 >= 60) {
          impact = -28;
          severity = "critical";
        } else if (top1 >= 40) {
          impact = -18;
          severity = "high";
        } else if (top1 >= 25) {
          impact = -10;
          severity = "moderate";
        }
        if (top10 != null && top10 >= 90) impact -= 8;
        else if (top10 != null && top10 >= 75) impact -= 4;
      }
      add({
        id: "holders-top",
        category: "holders",
        title: recognized ? "Holder concentration (recognized asset)" : "Largest holder share",
        detection: recognized
          ? "Large balances are common for this asset. Shown as evidence, not penalized as a rug signal."
          : "Share of the largest non-LP holder we could identify.",
        evidence: `Top holder ${top1.toFixed(2)}%${top10 != null ? `. Top 10 ${top10.toFixed(2)}%.` : ""} Total holders ${input.intel.totalHolders ?? "unknown"}.`,
        severity: recognized ? "info" : severity,
        confidence: 0.7,
        source: input.intel.source,
        action: recognized
          ? "Still review who can move the largest balances."
          : "High concentration means few wallets can move the market.",
        impact,
      });
    }
    if (input.intel.creator) {
      const pct = input.intel.creatorPct;
      let impact = 0;
      let severity: Severity = "info";
      if (!recognized && pct != null) {
        if (pct >= 15) {
          impact = -12;
          severity = "high";
        } else if (pct >= 5) {
          impact = -6;
          severity = "moderate";
        }
      }
      add({
        id: "creator-balance",
        category: "developer",
        title: "Creator wallet identified",
        detection: "Launch creator reported by the holder index.",
        evidence: `${input.intel.creator}${pct != null ? ` holds about ${pct.toFixed(2)}% of supply.` : " Supply share UNKNOWN."}`,
        severity: pct == null ? "unknown" : severity,
        confidence: pct == null ? 0.4 : 0.6,
        source: input.intel.source,
        action: "Review the creator wallet before trusting a new launch.",
        impact,
      });
    } else {
      add({
        id: "creator-unknown",
        category: "developer",
        title: "Creator wallet unknown",
        detection: "No creator address was returned.",
        evidence: "creator = null",
        severity: "unknown",
        confidence: 0,
        source: input.intel.source,
        action: "Origin tracing is incomplete.",
        impact: 0,
      });
    }
    if (typeof input.intel.graphInsiders === "number" && input.intel.graphInsiders > 0) {
      add({
        id: "insiders",
        category: "developer",
        title: "Insider network flag",
        detection: "External report counted insider-graph links.",
        evidence: `${input.intel.graphInsiders} insider signal(s). This is a provider heuristic, not a court-grade cluster proof.`,
        severity: "high",
        confidence: 0.55,
        source: input.intel.source,
        action: "Treat connected early wallets as a review item.",
        impact: recognized ? 0 : -14,
      });
    }
    if (input.intel.rugged === true) {
      add({
        id: "rugged-flag",
        category: "threat",
        title: "External rugged flag",
        detection: "RugCheck marked this mint rugged.",
        evidence: "rugged = true. SOLSCAN did not independently replay the entire pool history.",
        severity: "critical",
        confidence: 0.65,
        source: input.intel.source,
        action: "Avoid adding exposure until you verify the pool yourself.",
        impact: recognized ? -10 : -40,
      });
    } else if (input.intel.rugged === false) {
      add({
        id: "rugged-clear",
        category: "threat",
        title: "No rugged flag from RugCheck",
        detection: "The external report's rugged boolean is false.",
        evidence: "rugged = false. This is not a proof of safety.",
        severity: "info",
        confidence: 0.5,
        source: input.intel.source,
        action: "Keep reading the other categories.",
        impact: 0,
      });
    }
    if (input.intel.lpLockedPct != null) {
      const locked = input.intel.lpLockedPct;
      let impact = 0;
      let severity: Severity = "info";
      if (!recognized) {
        if (locked < 20) {
          impact = -8;
          severity = "moderate";
        } else if (locked < 80) {
          impact = -3;
          severity = "low";
        }
      }
      add({
        id: "lp-lock",
        category: "liquidity",
        title: "Reported LP lock percent",
        detection: "Lock figure comes from RugCheck, not a SOLSCAN custody check.",
        evidence: `${locked.toFixed(1)}% reported locked across indexed markets (${input.intel.marketCount ?? "?"} markets).`,
        severity,
        confidence: 0.5,
        source: input.intel.source,
        action: "Unlocked liquidity can be pulled. Confirm the pool you actually trade.",
        impact,
      });
    }
  }

  if (!input.market || !input.market.ok) {
    add({
      id: "market-unknown",
      category: "liquidity",
      title: "Market data unavailable",
      detection: "DexScreener did not return a usable response.",
      evidence: input.market?.error ?? "Request failed.",
      severity: "unknown",
      confidence: 0,
      source: "DexScreener",
      action: "Liquidity depth is UNKNOWN, not safe.",
      impact: 0,
    });
    add({
      id: "trading-unknown",
      category: "trading",
      title: "Trading pattern unknown",
      detection: "Buy/sell counts require a market feed.",
      evidence: "No pair counters.",
      severity: "unknown",
      confidence: 0,
      source: "DexScreener",
      action: "Do not infer healthy trading from silence.",
      impact: 0,
    });
  } else if (!input.market.best) {
    add({
      id: "no-pool",
      category: "liquidity",
      title: "No indexed liquidity pool",
      detection: "DexScreener returned no Solana pair for this mint.",
      evidence: "pairs = 0. A private pool could still exist.",
      severity: recognized ? "info" : "high",
      confidence: 0.6,
      source: "DexScreener",
      action: "Absence of an indexed pool is a liquidity risk for unrecognized tokens.",
      impact: recognized ? 0 : -16,
    });
    add({
      id: "trading-no-pool",
      category: "trading",
      title: "No indexed trades",
      detection: "Without a pair, wash-trade checks were not run.",
      evidence: "UNKNOWN",
      severity: "unknown",
      confidence: 0,
      source: "DexScreener",
      action: "Trading manipulation status is unknown.",
      impact: 0,
    });
  } else {
    const best = input.market.best;
    const liq = best.liquidityUsd;
    let impact = 0;
    let severity: Severity = "info";
    const ageHours =
      best.pairCreatedAt != null ? (Date.now() - best.pairCreatedAt) / 3_600_000 : null;
    if (!recognized && liq != null) {
      if (liq < 1_000) {
        impact = -16;
        severity = "high";
      } else if (liq < 10_000) {
        impact = -8;
        severity = "moderate";
      }
    }
    add({
      id: "liq-best",
      category: "liquidity",
      title: "Best indexed pool",
      detection: "Deepest DexScreener pair we received.",
      evidence: `${best.dex} / ${best.quoteSymbol}. Liquidity ${liq == null ? "UNKNOWN" : `$${Math.round(liq).toLocaleString()}`}. Price ${best.priceUsd == null ? "UNKNOWN" : `$${best.priceUsd}`}.`,
      severity: liq == null ? "unknown" : severity,
      confidence: liq == null ? 0.4 : 0.75,
      source: "DexScreener",
      action: "Thin liquidity means exits can move the price violently.",
      impact,
    });
    if (ageHours != null && ageHours < 24) {
      add({
        id: "pair-new",
        category: "liquidity",
        title: "Pool created within 24 hours",
        detection: "The best pair's creation timestamp is recent.",
        evidence: `${ageHours.toFixed(1)} hours old.`,
        severity: "low",
        confidence: 0.7,
        source: "DexScreener pairCreatedAt",
        action: "New pools have less history. Age alone is not proof of a scam.",
        impact: recognized ? 0 : -4,
      });
    }
    const vol = best.volumeH24;
    if (vol != null && liq != null && liq > 0 && vol / liq > 20 && !recognized) {
      add({
        id: "vol-liq",
        category: "trading",
        title: "Volume is far above liquidity",
        detection: "24h volume divided by pool liquidity exceeds 20.",
        evidence: `Volume $${Math.round(vol).toLocaleString()} vs liquidity $${Math.round(liq).toLocaleString()}. This can be real demand or wash activity. It is a heuristic.`,
        severity: "moderate",
        confidence: 0.4,
        source: "DexScreener",
        action: "Do not treat volume as organic without wallet-level proof.",
        impact: -8,
      });
    } else if (best.buysH24 != null && best.sellsH24 != null) {
      add({
        id: "buys-sells",
        category: "trading",
        title: "Indexed buy and sell counts",
        detection: "Pair transaction counters for 24h. Individual wallets were not clustered.",
        evidence: `${best.buysH24} buys / ${best.sellsH24} sells on the best pair. Wash-trade proof is UNKNOWN.`,
        severity: "info",
        confidence: 0.45,
        source: "DexScreener",
        action: "Counts are not a manipulation verdict.",
        impact: 0,
      });
    } else {
      add({
        id: "trading-partial",
        category: "trading",
        title: "Trade counters missing",
        detection: "Price or liquidity arrived without buy/sell counts.",
        evidence: "UNKNOWN",
        severity: "unknown",
        confidence: 0.2,
        source: "DexScreener",
        action: "Manipulation status is unknown.",
        impact: 0,
      });
    }
  }

  if (!input.activity || !input.activity.ok) {
    add({
      id: "activity-unknown",
      category: "walletHistory",
      title: "Mint transaction window unavailable",
      detection: "Recent signatures could not be listed.",
      evidence: input.activity?.error ?? "RPC failed.",
      severity: "unknown",
      confidence: 0,
      source: "Solana RPC getSignaturesForAddress",
      action: "History is UNKNOWN. This is not a clean bill of health.",
      impact: 0,
    });
  } else {
    add({
      id: "activity-window",
      category: "walletHistory",
      title: "Bounded signature window",
      detection: input.activity.note,
      evidence: `${input.activity.returned} signatures returned (limit ${input.activity.limit}). Failed signatures in window: ${input.activity.signatures.filter((s) => s.err).length}.`,
      severity: "info",
      confidence: 0.5,
      source: input.activity.source,
      action: "Do not describe this window as the full launch history.",
      impact: 0,
    });
  }

  if (!input.creator || !input.creator.ok) {
    add({
      id: "creator-profile-unknown",
      category: "walletHistory",
      title: "Creator history not loaded",
      detection: "A separate creator-wallet read did not complete.",
      evidence: input.creator?.error ?? "No creator profile.",
      severity: "unknown",
      confidence: 0,
      source: "Solana RPC",
      action: "Creator funding path is UNKNOWN.",
      impact: 0,
    });
  } else {
    add({
      id: "creator-profile",
      category: "walletHistory",
      title: "Creator wallet snapshot",
      detection: input.creator.note,
      evidence: `${input.creator.address} SOL balance ${input.creator.sol ?? "UNKNOWN"}. Signatures in window: ${input.creator.signatures.length}.`,
      severity: "info",
      confidence: 0.45,
      source: "Solana RPC",
      action: "This is not a full cluster map or a list of prior launches.",
      impact: 0,
    });
  }

  if (DENYLIST_MINTS.includes(core.mint)) {
    add({
      id: "deny-mint",
      category: "threat",
      title: "Mint is on the embedded denylist",
      detection: "Exact mint match in SOLSCAN's sourced denylist.",
      evidence: core.mint,
      severity: "critical",
      confidence: 0.9,
      source: "SOLSCAN embedded list",
      action: "Do not interact.",
      impact: -50,
    });
  } else {
    add({
      id: "deny-clear",
      category: "threat",
      title: "Embedded denylist",
      detection: "No exact match in the local denylist. The list is intentionally small and incomplete.",
      evidence: `${DENYLIST_MINTS.length} mint entries, ${DENYLIST_WALLETS.length} wallet entries.`,
      severity: "info",
      confidence: 0.3,
      source: "SOLSCAN embedded list",
      action: "Absence from this list is not safety.",
      impact: 0,
    });
  }

  if (
    !recognized &&
    core.mintAuthority &&
    (input.intel?.top1Pct ?? 0) >= 40 &&
    input.market?.best?.pairCreatedAt &&
    Date.now() - input.market.best.pairCreatedAt < 48 * 3_600_000
  ) {
    add({
      id: "fresh-concentrated",
      category: "threat",
      title: "Fresh pool, active mint, concentrated supply",
      detection: "Three independent observations landed together.",
      evidence: "Mint authority set, top holder ≥ 40%, pool younger than 48 hours.",
      severity: "critical",
      confidence: 0.7,
      source: "SOLSCAN combined evidence",
      action: "This pattern is common in launches that inflate supply into a thin pool.",
      impact: -12,
    });
  }

  const categories: CategoryScore[] = (Object.keys(LABELS) as RiskCategory[]).map((id) => {
    const mine = indicators.filter((i) => i.category === id);
    const scored = known.has(id) && mine.some((i) => i.severity !== "unknown");
    if (!scored) return { id, label: LABELS[id], status: "unknown", score: null };
    const impact = mine.reduce((sum, i) => sum + i.impact, 0);
    return { id, label: LABELS[id], status: "scored", score: clamp(100 + impact, 0, 100) };
  });

  const weightTotal = Object.values(WEIGHTS).reduce((a, b) => a + b, 0);
  const weightKnown = (Object.keys(WEIGHTS) as RiskCategory[]).reduce((sum, id) => {
    const cat = categories.find((c) => c.id === id);
    return sum + (cat?.status === "scored" ? WEIGHTS[id] : 0);
  }, 0);
  const confidence = weightTotal === 0 ? 0 : weightKnown / weightTotal;
  const impactSum = indicators.reduce((sum, i) => sum + i.impact, 0);
  const value = clamp(Math.round(100 + impactSum), 0, 100);
  const holdersKnown = categories.find((c) => c.id === "holders")?.status === "scored";
  const partial = confidence < 0.62 || !holdersKnown;
  return {
    status: partial ? "partial" : "scored",
    value,
    classification: partial ? `Partial · ${classification(value)}` : classification(value),
    confidence: Math.round(confidence * 100) / 100,
    disclaimer: SCORE_DISCLAIMER,
    categories,
    indicators,
  };
}

export function nftVerdict(input: ScoreInput, score: ScoreReport): NftVerdict {
  const core = input.core;
  const supply = core?.supplyRaw != null ? BigInt(core.supplyRaw) : null;
  const isNft = core?.ok === true && core.decimals === 0 && supply === 1n;
  if (!isNft) {
    return {
      applies: false,
      band: "review",
      title: "REVIEW / NOT CLASSIFIED AS A 1-OF-1 NFT",
      explanation:
        "SOLSCAN only applies the NFT keep-or-review bands when decimals are 0 and supply is exactly 1. This mint does not match that shape, or the supply could not be read. Use the token report. No price target is implied.",
    };
  }
  const reasons: string[] = [];
  if (core?.mintAuthority) reasons.push("mint authority is still set");
  if (core?.freezeAuthority) reasons.push("freeze authority is still set");
  if (input.intel?.rugged) reasons.push("an external rugged flag is present");
  if (score.value != null && score.value < 45) reasons.push("the security score is in a high-risk band");
  if (reasons.length) {
    return {
      applies: true,
      band: "high",
      title: "HIGH RISK / CONSIDER AVOIDING",
      explanation: `Critical controls or flags: ${reasons.join("; ")}. This is not a price forecast and nothing will be sold automatically.`,
    };
  }
  const soft: string[] = [];
  if (score.status !== "scored") soft.push("the score is only partial");
  if (core?.metadata.status !== "ok") soft.push("metadata is incomplete");
  if (core?.metadata.mutable !== false) soft.push("metadata is mutable or mutability is unknown");
  if (core?.metadata.collection === undefined) soft.push("verified collection status was not proven");
  if (input.market?.best?.priceUsd == null) soft.push("a trade price was not indexed");
  if (soft.length) {
    return {
      applies: true,
      band: "review",
      title: "REVIEW / INSUFFICIENT OR ELEVATED RISK",
      explanation: `Hold is not justified because ${soft.join("; ")}. Missing data is unknown, not safe. No future value is promised.`,
    };
  }
  return {
    applies: true,
    band: "hold",
    title: "HOLD / NO CRITICAL RISK DETECTED",
    explanation:
      "Supply is 1, decimals are 0, mint and freeze authorities are unset, and metadata was readable and immutable. That is not a promise of authenticity, rarity, or future price.",
  };
}
