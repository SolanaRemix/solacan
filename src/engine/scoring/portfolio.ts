import type { AssetRecord, PortfolioReport } from "../types.ts";

function clamp(n: number) {
  return Math.max(0, Math.min(100, Math.round(n)));
}

export function scorePortfolio(assets: AssetRecord[]): PortfolioReport["portfolioScore"] {
  if (!assets.length) {
    return {
      status: "empty",
      value: null,
      classification: "No assets to score",
      confidence: 0,
      coverage: 0,
      notes: ["This address has no SOL and no non-zero token accounts in the scan."],
      components: [],
    };
  }

  const scored = assets.filter((asset) => asset.score.value != null);
  const priced = scored.filter((asset) => asset.valueUsd != null && asset.valueUsd > 0);
  const pricedUsd = priced.reduce((sum, asset) => sum + (asset.valueUsd ?? 0), 0);
  const coverage = assets.length ? scored.length / assets.length : 0;
  const notes = [
    "Portfolio score is value-weighted. It is not the average of token scores.",
    "Unpriced assets are excluded from the weight and are not treated as safe.",
  ];

  if (!priced.length || coverage < 0.5) {
    return {
      status: "incomplete",
      value: null,
      classification: "INCOMPLETE ANALYSIS",
      confidence: Math.round(coverage * 40) / 100,
      coverage: Math.round(coverage * 100) / 100,
      notes: [
        ...notes,
        priced.length
          ? "Fewer than half of the assets produced a score, so the rollup is withheld."
          : "No priced, scored assets were available, so a value-weighted score would be invented.",
      ],
      components: [
        { id: "coverage", label: "Data coverage", detail: `${scored.length} of ${assets.length} assets scored.` },
        { id: "unpriced", label: "Unpriced exposure", detail: `${assets.filter((asset) => asset.valueUsd == null).length} assets have no verified price.` },
      ],
    };
  }

  const weighted = priced.reduce((sum, asset) => sum + (asset.score.value ?? 0) * (asset.valueUsd ?? 0), 0) / pricedUsd;
  const top = priced.reduce((best, asset) => ((asset.valueUsd ?? 0) > (best.valueUsd ?? 0) ? asset : best), priced[0]);
  const topShare = (top.valueUsd ?? 0) / pricedUsd;
  const concentrationPenalty = topShare > 0.85 ? Math.round((topShare - 0.85) * 20) : 0;
  const highRiskUsd = priced.filter((asset) => (asset.score.value ?? 100) < 50).reduce((sum, asset) => sum + (asset.valueUsd ?? 0), 0);
  const highShare = highRiskUsd / pricedUsd;
  const highPenalty = highShare > 0.2 ? 8 : 0;
  const criticalAssets = assets.filter((asset) => asset.alerts.critical > 0).length;
  const criticalPenalty = Math.min(15, criticalAssets * 5);
  const value = clamp(weighted - concentrationPenalty - highPenalty - criticalPenalty);
  const pricedConfidence = priced.reduce((sum, asset) => sum + asset.score.confidence, 0) / priced.length;
  const pricedShareOfRows = priced.length / assets.length;
  const confidence = Math.min(0.92, pricedConfidence * (0.62 + 0.38 * Math.min(1, pricedShareOfRows / 0.35)));
  if (pricedShareOfRows < 0.5) {
    notes.push("Most rows have no verified price. The score describes the priced book only. Unpriced assets are not safe.");
  }

  return {
    status: "scored",
    value,
    classification: value >= 90 ? "Low detected risk" : value >= 75 ? "Moderate-low risk" : value >= 50 ? "Elevated risk" : value >= 25 ? "High risk" : "Critical risk",
    confidence: Math.round(confidence * 100) / 100,
    coverage: Math.round(coverage * 100) / 100,
    notes,
    components: [
      {
        id: "weighted",
        label: "Value-weighted exposure",
        detail: `${priced.length} priced assets, weighted mean ${Math.round(weighted)} before portfolio adjustments.`,
      },
      {
        id: "concentration",
        label: "Concentration",
        detail:
          concentrationPenalty > 0
            ? `${top.symbol} is ${Math.round(topShare * 100)}% of priced value (−${concentrationPenalty}).`
            : `Largest priced holding is ${Math.round(topShare * 100)}% of priced value.`,
      },
      {
        id: "high-risk",
        label: "High-risk exposure",
        detail: `${Math.round(highShare * 100)}% of priced value sits in assets scored under 50${highPenalty ? ` (−${highPenalty})` : ""}.`,
      },
      {
        id: "critical",
        label: "Critical threats",
        detail: criticalAssets ? `${criticalAssets} asset(s) with a critical finding (−${criticalPenalty}).` : "No critical findings in this scan.",
      },
      {
        id: "unpriced",
        label: "Unpriced exposure",
        detail: `${assets.filter((asset) => asset.valueUsd == null).length} assets are UNPRICED and were left out of the weight.`,
      },
    ],
  };
}
