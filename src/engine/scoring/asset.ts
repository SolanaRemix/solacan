import { analyzeAsset, type RuleInput } from "../security/analyze.ts";
import type { AssetScore, CategoryBreakdown, Finding, RiskClass } from "../types.ts";

const WEIGHTS: { id: string; label: string; weight: number }[] = [
  { id: "authority", label: "Token authority", weight: 0.26 },
  { id: "extensions", label: "Token extensions", weight: 0.12 },
  { id: "holders", label: "Holder concentration", weight: 0.16 },
  { id: "liquidity", label: "Liquidity", weight: 0.16 },
  { id: "metadata", label: "Metadata", weight: 0.08 },
  { id: "developer", label: "Creator history", weight: 0.1 },
  { id: "behavior", label: "Trading behavior", weight: 0.12 },
];

export function classification(value: number): RiskClass {
  if (value >= 90) return "Low detected risk";
  if (value >= 75) return "Moderate-low risk";
  if (value >= 50) return "Elevated risk";
  if (value >= 25) return "High risk";
  return "Critical risk";
}

function clamp(n: number) {
  return Math.max(0, Math.min(100, Math.round(n)));
}

export function scoreFromRules(input: RuleInput): { score: AssetScore; findings: Finding[] } {
  const findings = analyzeAsset(input);
  if (findings.some((row) => row.id === "threat-denylist")) {
    return {
      findings,
      score: {
        value: 0,
        classification: "Critical risk",
        confidence: 0.95,
        coverage: 1,
        breakdown: WEIGHTS.map((row) => ({ id: row.id, label: row.label, status: "scored" as const, score: row.id === "authority" ? 0 : null })).map((row) =>
          row.id === "authority" ? row : { ...row, status: "unknown" as const },
        ),
      },
    };
  }
  if (!input.onchainOk && input.kind !== "native") {
    return {
      findings,
      score: {
        value: null,
        classification: "Incomplete",
        confidence: 0.2,
        coverage: 0,
        breakdown: WEIGHTS.map((row) => ({ id: row.id, label: row.label, status: "unknown" as const, score: null })),
      },
    };
  }

  const categories = categoriesFor(input, findings);
  let weight = 0;
  let acc = 0;
  let confidence = 0;
  for (const row of categories) {
    const spec = WEIGHTS.find((item) => item.id === row.id);
    if (!spec || row.status !== "scored" || row.score == null) continue;
    weight += spec.weight;
    acc += spec.weight * row.score;
    confidence += spec.weight * confidenceFor(row.id, input);
  }
  const total = WEIGHTS.reduce((sum, row) => sum + row.weight, 0);
  if (weight === 0) {
    return {
      findings,
      score: {
        value: null,
        classification: "Incomplete",
        confidence: 0.2,
        coverage: 0,
        breakdown: categories,
      },
    };
  }
  const value = clamp(acc / weight);
  return {
    findings,
    score: {
      value,
      classification: classification(value),
      confidence: Math.round((confidence / weight) * 100) / 100,
      coverage: Math.round((weight / total) * 100) / 100,
      breakdown: categories,
    },
  };
}

function confidenceFor(id: string, input: RuleInput) {
  if (id === "authority" || id === "extensions") return input.kind === "native" ? 0.99 : 0.95;
  if (id === "holders" || id === "developer" || id === "behavior") return 0.62;
  if (id === "liquidity") return 0.7;
  return 0.8;
}

function categoriesFor(input: RuleInput, findings: Finding[]): CategoryBreakdown[] {
  const hit = (id: string) => findings.filter((row) => row.category === labelOf(id) && row.impact !== 0);
  const worst = (id: string, neutral: number) => {
    const impact = hit(id).reduce((sum, row) => sum + row.impact, 0);
    return clamp(neutral + impact);
  };

  const authority: CategoryBreakdown =
    input.kind === "native"
      ? { id: "authority", label: "Token authority", status: "scored", score: 98 }
      : { id: "authority", label: "Token authority", status: "scored", score: worst("authority", 100) };

  const extensions: CategoryBreakdown =
    input.kind === "native"
      ? { id: "extensions", label: "Token extensions", status: "scored", score: 100 }
      : input.program === "unknown"
        ? { id: "extensions", label: "Token extensions", status: "unknown", score: null }
        : { id: "extensions", label: "Token extensions", status: "scored", score: worst("extensions", input.program === "token-2022" ? 94 : 100) };

  const holders: CategoryBreakdown =
    input.topHoldersPct == null
      ? { id: "holders", label: "Holder concentration", status: "unknown", score: null }
      : { id: "holders", label: "Holder concentration", status: "scored", score: worst("holders", 100) };

  const liquidity: CategoryBreakdown =
    input.kind === "native"
      ? { id: "liquidity", label: "Liquidity", status: "scored", score: 96 }
      : input.liquidityUsd == null
        ? { id: "liquidity", label: "Liquidity", status: "unknown", score: null }
        : { id: "liquidity", label: "Liquidity", status: "scored", score: worst("liquidity", input.recognized ? 96 : 100) };

  const metadata: CategoryBreakdown =
    input.kind === "native" || input.recognized || input.metadataStatus === "ok"
      ? { id: "metadata", label: "Metadata", status: "scored", score: worst("metadata", 100) }
      : input.metadataStatus === "unavailable"
        ? { id: "metadata", label: "Metadata", status: "unknown", score: null }
        : { id: "metadata", label: "Metadata", status: "scored", score: worst("metadata", 100) };

  const developer: CategoryBreakdown =
    input.kind === "native"
      ? { id: "developer", label: "Creator history", status: "scored", score: 100 }
      : input.devMints == null
        ? { id: "developer", label: "Creator history", status: "unknown", score: null }
        : { id: "developer", label: "Creator history", status: "scored", score: worst("developer", input.devMints > 0 && input.devMints < 25 ? 88 : 96) };

  const behaviorKnown = findings.some((row) => row.category === "Trading behavior" && row.impact !== 0) || input.priceChange24h != null || input.buyVolume24h != null;
  const behavior: CategoryBreakdown = !behaviorKnown
    ? { id: "behavior", label: "Trading behavior", status: "unknown", score: null }
    : { id: "behavior", label: "Trading behavior", status: "scored", score: worst("behavior", 92) };

  return [authority, extensions, holders, liquidity, metadata, developer, behavior];
}

function labelOf(id: string) {
  return WEIGHTS.find((row) => row.id === id)?.label ?? id;
}
