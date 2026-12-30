import { useEffect, useRef, useState } from "react";
import { scanPortfolio } from "@/lib/solana/api";
import type { AssetRecord, PortfolioReport } from "@/engine/types";

const CACHE = new Map<string, { at: number; report: PortfolioReport }>();

export function peekAsset(mint: string): AssetRecord | null {
  for (const entry of CACHE.values()) {
    const hit = entry.report.assets.find((asset) => asset.mint === mint);
    if (hit) return hit;
  }
  return null;
}

export function usePortfolio(address: string | null) {
  const [report, setReport] = useState<PortfolioReport | null>(null);
  const [phase, setPhase] = useState<"idle" | "loading" | "ready" | "error">("idle");
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);
  const force = useRef(false);

  useEffect(() => {
    if (!address) {
      setReport(null);
      setPhase("idle");
      setError(null);
      return;
    }
    const hit = CACHE.get(address);
    if (hit && !force.current && Date.now() - hit.at < 60_000) {
      setReport(hit.report);
      setPhase(hit.report.ok ? "ready" : "error");
      setError(hit.report.ok ? null : (hit.report.error ?? "Scan failed"));
      return;
    }
    force.current = false;
    let cancel = false;
    setPhase("loading");
    setError(null);
    void scanPortfolio({ data: { address } })
      .then((next) => {
        if (cancel) return;
        CACHE.set(address, { at: Date.now(), report: next });
        setReport(next);
        setPhase(next.ok ? "ready" : "error");
        setError(next.ok ? null : (next.error ?? "Scan failed"));
      })
      .catch((err: unknown) => {
        if (cancel) return;
        setPhase("error");
        setError(err instanceof Error ? err.message : "Scan failed");
      });
    return () => {
      cancel = true;
    };
  }, [address, tick]);

  return {
    report,
    phase,
    error,
    refresh: () => {
      if (address) CACHE.delete(address);
      force.current = true;
      setTick((value) => value + 1);
    },
  };
}
