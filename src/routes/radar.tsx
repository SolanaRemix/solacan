import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { short } from "@/components/solscan/format";
import { Shell } from "@/components/solscan/shell";
import { useSession } from "@/components/solscan/store";
import { fetchRadar } from "@/lib/solana/api";
import type { RadarItem } from "@/lib/solana/types";

export const Route = createFileRoute("/radar")({ component: RadarPage });

const FILTERS = ["Profiles", "Boosts", "Your high-risk scans", "Whale", "Liquidity alerts", "NFT alerts"] as const;

function RadarPage() {
  const history = useSession((s) => s.history);
  const [items, setItems] = useState<RadarItem[]>([]);
  const [note, setNote] = useState("Loading the shared cache.");
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("Profiles");

  useEffect(() => {
    void useSession.persist.rehydrate();
    void fetchRadar()
      .then((data) => {
        setItems(data.items);
        setNote(data.note);
        setError(data.error ?? null);
      })
      .catch((err: unknown) => setError(err instanceof Error ? err.message : "Radar failed"));
  }, []);

  const local = history.filter((item) => item.kind !== "wallet" && item.score != null && item.score < 50);
  const visible =
    filter === "Boosts" ? items.filter((item) => item.feed === "boost") : filter === "Profiles" ? items.filter((item) => item.feed === "profile") : [];

  return (
    <Shell>
      <p className="kicker">Live radar</p>
      <h1 className="mt-2 text-2xl font-semibold">What just appeared</h1>
      <p className="mt-2 max-w-xl text-sm text-muted">{note}</p>
      <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
        {FILTERS.map((item) => (
          <button key={item} type="button" className={filter === item ? "btn btn-primary shrink-0" : "btn btn-ghost shrink-0"} onClick={() => setFilter(item)}>
            {item}
          </button>
        ))}
      </div>
      {error ? <p className="mt-3 text-sm text-amber">{error}</p> : null}

      {filter === "Whale" || filter === "Liquidity alerts" || filter === "NFT alerts" ? (
        <section className="card mt-4 p-4">
          <h2 className="text-base font-semibold">Not available</h2>
          <p className="mt-2 text-sm text-muted">
            This filter needs a streaming indexer credential that is not configured. SOLSCAN will not invent whale prints, liquidity pulls, or NFT alerts.
          </p>
        </section>
      ) : null}

      {filter === "Your high-risk scans" ? (
        <ul className="mt-4 grid gap-2">
          {local.length === 0 ? <li className="text-sm text-muted">No local scan on this device scored under 50.</li> : null}
          {local.map((item) => (
            <li key={item.address}>
              <Link to="/scan" search={{ q: item.address }} className="card flex items-center justify-between px-3 py-3">
                <span>
                  <span className="block text-sm">{item.label}</span>
                  <span className="font-mono text-xs text-faint">{short(item.address)}</span>
                </span>
                <span className="font-mono text-ember">{item.score}</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : null}

      {filter === "Profiles" || filter === "Boosts" ? (
        <ul className="mt-4 grid gap-2">
          {visible.length === 0 ? <li className="text-sm text-muted">No rows in this feed right now.</li> : null}
          {visible.map((item) => (
            <li key={`${item.feed}-${item.address}`} className="card px-3 py-3">
              <div className="flex items-center justify-between gap-3">
                <span className="font-mono text-xs">{short(item.address, 8, 6)}</span>
                <Link to="/scan" search={{ q: item.address }} className="text-sm text-cyan">
                  Scan
                </Link>
              </div>
              {item.description ? <p className="mt-2 text-sm text-muted">{item.description}</p> : null}
              <a className="mt-2 inline-flex text-xs text-faint" href={item.url} target="_blank" rel="noreferrer">
                DexScreener profile
              </a>
            </li>
          ))}
        </ul>
      ) : null}
    </Shell>
  );
}
