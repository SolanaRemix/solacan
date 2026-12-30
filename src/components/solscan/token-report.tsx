import { Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import {
  fetchCreator,
  fetchMintActivity,
  fetchMintCore,
  fetchMintIntel,
  fetchMintMarket,
  resolveInput,
} from "@/lib/solana/api";
import { nftVerdict, scoreToken } from "@/lib/solana/score";
import type { CreatorProfile, MintActivity, MintCore, MintIntel, MintMarket, ResolveResult } from "@/lib/solana/types";
import { ago, short, usd, when } from "./format";
import { Gauge } from "./gauge";
import { useSession } from "./store";

type Load<T> = { state: "idle" | "run" | "done"; data: T | null };

const idle = { state: "idle" as const, data: null };

export function TokenExperience({ query, mode }: { query: string; mode: "token" | "nft" }) {
  const remember = useSession((s) => s.remember);
  const [resolved, setResolved] = useState<Load<ResolveResult>>(idle);
  const [core, setCore] = useState<Load<MintCore>>(idle);
  const [intel, setIntel] = useState<Load<MintIntel>>(idle);
  const [market, setMarket] = useState<Load<MintMarket>>(idle);
  const [activity, setActivity] = useState<Load<MintActivity>>(idle);
  const [creator, setCreator] = useState<Load<CreatorProfile>>(idle);

  useEffect(() => {
    if (!query) {
      setResolved(idle);
      return;
    }
    let dead = false;
    setResolved({ state: "run", data: null });
    setCore(idle);
    setIntel(idle);
    setMarket(idle);
    setActivity(idle);
    setCreator(idle);
    void resolveInput({ data: { q: query } })
      .then((data) => {
        if (!dead) setResolved({ state: "done", data });
      })
      .catch((err: unknown) => {
        if (!dead) {
          setResolved({
            state: "done",
            data: { kind: "not_found", query, message: err instanceof Error ? err.message : "Resolve failed" },
          });
        }
      });
    return () => {
      dead = true;
    };
  }, [query]);

  const mint = resolved.data?.kind === "mint" ? resolved.data.address : null;

  useEffect(() => {
    if (!mint) return;
    let dead = false;
    setCore({ state: "run", data: null });
    setIntel({ state: "run", data: null });
    setMarket({ state: "run", data: null });
    setActivity({ state: "run", data: null });
    const run = async <T,>(fn: () => Promise<T>, set: (v: Load<T>) => void) => {
      try {
        const data = await fn();
        if (!dead) set({ state: "done", data });
      } catch (err) {
        if (!dead) set({ state: "done", data: null });
        console.error(err);
      }
    };
    void run(() => fetchMintCore({ data: { mint } }), setCore);
    void run(() => fetchMintIntel({ data: { mint } }), setIntel);
    void run(() => fetchMintMarket({ data: { mint } }), setMarket);
    void run(() => fetchMintActivity({ data: { mint } }), setActivity);
    return () => {
      dead = true;
    };
  }, [mint]);

  const creatorAddress = intel.data?.creator ?? null;
  useEffect(() => {
    if (!creatorAddress) return;
    let dead = false;
    setCreator({ state: "run", data: null });
    void fetchCreator({ data: { address: creatorAddress } })
      .then((data) => {
        if (!dead) setCreator({ state: "done", data });
      })
      .catch(() => {
        if (!dead) setCreator({ state: "done", data: null });
      });
    return () => {
      dead = true;
    };
  }, [creatorAddress]);

  const score = useMemo(
    () =>
      scoreToken({
        core: core.data,
        intel: intel.data,
        market: market.data,
        activity: activity.data,
        creator: creator.data,
      }),
    [core.data, intel.data, market.data, activity.data, creator.data],
  );
  const verdict = useMemo(
    () => nftVerdict({ core: core.data, intel: intel.data, market: market.data, activity: activity.data, creator: creator.data }, score),
    [core.data, intel.data, market.data, activity.data, creator.data, score],
  );

  useEffect(() => {
    if (!mint || !core.data?.ok || core.state !== "done") return;
    const label = core.data.metadata.symbol || core.data.metadata.name || short(mint, 6, 6);
    remember({
      address: mint,
      kind: verdict.applies ? "nft" : "token",
      label,
      score: score.value,
      band: score.classification,
      at: Date.now(),
    });
  }, [mint, core.data, core.state, score.value, score.classification, verdict.applies, remember]);

  if (!query) {
    return (
      <div className="card p-5">
        <p className="kicker">Ready</p>
        <h1 className="mt-2 text-2xl font-semibold">{mode === "nft" ? "NFT intelligence" : "Token intelligence"}</h1>
        <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">
          Paste a mint, a token name, or a transaction signature. Stages below complete only after each provider responds. Missing data stays unknown.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Example q="EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v" label="USDC" to={mode === "nft" ? "/nft" : "/scan"} />
          <Example q="DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263" label="BONK" to={mode === "nft" ? "/nft" : "/scan"} />
        </div>
      </div>
    );
  }

  const stages = [
    { label: "Resolving the address", status: resolved.state === "run" ? "run" : resolved.state === "done" ? "ok" : "wait" },
    { label: "Inspecting authorities and metadata", status: core.state === "idle" ? "wait" : core.state === "run" ? "run" : core.data?.ok ? "ok" : "bad" },
    { label: "Investigating holders", status: mark(intel.state, intel.data?.ok) },
    { label: "Checking liquidity", status: mark(market.state, market.data?.ok) },
    { label: "Reading recent transactions", status: mark(activity.state, activity.data?.ok) },
    { label: "Investigating creator wallet", status: creatorAddress ? mark(creator.state, creator.data?.ok) : intel.state === "done" ? "bad" : "wait" },
  ];

  return (
    <div className="flex flex-col gap-4">
      <section className="card relative overflow-hidden p-4" aria-live="polite">
        <p className="kicker">Scan</p>
        <ul className="mt-3 grid gap-2">
          {stages.map((item) => (
            <li key={item.label} className="flex items-center justify-between gap-3 text-sm">
              <span>{item.label}</span>
              <StagePill status={item.status} />
            </li>
          ))}
        </ul>
      </section>

      {resolved.state === "done" && resolved.data && resolved.data.kind !== "mint" ? (
        <ResolveCard result={resolved.data} />
      ) : null}

      {core.data && !core.data.ok ? (
        <section className="card p-4">
          <h1 className="text-lg font-semibold">Mint read failed</h1>
          <p className="mt-2 text-sm text-muted">{core.data.error}</p>
          <p className="mt-2 text-sm text-amber">No security score was generated.</p>
        </section>
      ) : null}

      {core.data?.ok ? (
        <>
          <section className="card p-4">
            <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
              <Gauge value={score.value} label={score.status === "insufficient" ? "No score" : score.classification} pending={core.state === "run" || intel.state === "run" || market.state === "run"} />
              <div className="min-w-0">
                <p className="kicker">{core.data.recognized ? `Recognized · ${core.data.recognized.issuer}` : core.data.program}</p>
                <h1 className="mt-1 text-2xl font-semibold">
                  {core.data.metadata.symbol || core.data.metadata.name || "Unnamed mint"}
                </h1>
                <p className="break-all font-mono text-xs text-muted">{core.data.mint}</p>
                <p className="mt-2 text-sm text-muted">
                  Confidence {Math.round(score.confidence * 100)}% · checked {ago(core.data.checkedAt)}
                </p>
                <p className="mt-2 text-sm leading-relaxed text-muted">{score.disclaimer}</p>
              </div>
            </div>
            {mode === "nft" || verdict.applies ? (
              <div className="mt-4 rounded-xl border border-line bg-ink p-3">
                <p className="kicker">NFT keep or review</p>
                <h2 className="mt-1 text-base font-semibold">{verdict.title}</h2>
                <p className="mt-1 text-sm leading-relaxed text-muted">{verdict.explanation}</p>
              </div>
            ) : null}
          </section>

          <section className="grid gap-2 sm:grid-cols-3">
            {score.categories.map((cat) => (
              <div key={cat.id} className="card px-3 py-3">
                <div className="text-xs text-muted">{cat.label}</div>
                <div className="mt-1 font-mono text-lg">{cat.status === "unknown" || cat.score == null ? "UNKNOWN" : cat.score}</div>
              </div>
            ))}
          </section>

          <section className="card p-4">
            <h2 className="text-base font-semibold">Authorities</h2>
            <dl className="mt-3 grid gap-3 text-sm">
              <Fact label="Mint authority" value={showAuth(core.data.mintAuthority)} />
              <Fact label="Freeze authority" value={showAuth(core.data.freezeAuthority)} />
              <Fact label="Supply" value={core.data.supplyUi ?? "Unknown"} />
              <Fact label="Decimals" value={core.data.decimals == null ? "Unknown" : String(core.data.decimals)} />
              <Fact label="Metadata" value={core.data.metadata.status} />
              <Fact label="Update authority" value={core.data.metadata.updateAuthority ?? "Unknown"} />
              <Fact
                label="Collection"
                value={
                  core.data.metadata.collection === undefined
                    ? "Unknown"
                    : core.data.metadata.collection === null
                      ? "None on metadata"
                      : `${short(core.data.metadata.collection.key)} · verified ${core.data.metadata.collection.verified ? "yes" : "no"}`
                }
              />
            </dl>
            {core.data.extensions.length ? (
              <ul className="mt-3 grid gap-2 text-sm text-muted">
                {core.data.extensions.map((ext) => (
                  <li key={ext.name}>
                    {ext.name}: {ext.summary}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-sm text-muted">No token extensions were present on the parsed mint.</p>
            )}
          </section>

          <section className="card p-4">
            <h2 className="text-base font-semibold">Why the score moved</h2>
            <ul className="mt-3 grid gap-3">
              {score.indicators.map((item) => (
                <li key={item.id} className="rounded-xl border border-line bg-ink p-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-sm font-semibold">{item.title}</div>
                      <div className="text-xs uppercase text-faint">{item.category}</div>
                    </div>
                    <div className="text-right font-mono text-xs">
                      <div className={tone(item.severity)}>{item.severity}</div>
                      <div className="text-muted">{item.impact > 0 ? `+${item.impact}` : item.impact}</div>
                    </div>
                  </div>
                  <p className="mt-2 text-sm text-muted">{item.detection}</p>
                  <p className="mt-1 break-all text-xs text-faint">Evidence: {item.evidence}</p>
                  <p className="mt-1 text-xs text-faint">
                    {item.source} · confidence {Math.round(item.confidence * 100)}% · {item.action}
                  </p>
                </li>
              ))}
            </ul>
          </section>

          <section className="card p-4">
            <h2 className="text-base font-semibold">Holders</h2>
            {!intel.data?.ok ? (
              <p className="mt-2 text-sm text-amber">Holder data unavailable. {intel.data?.error ?? "Still loading or the provider failed."} Concentration is UNKNOWN.</p>
            ) : (
              <>
                <p className="mt-2 text-sm text-muted">
                  {intel.data.totalHolders ?? "Unknown"} indexed holders · top non-LP {intel.data.top1Pct?.toFixed(2) ?? "unknown"}% · source {intel.data.source}. LP-tagged rows are pools or lockers when the report exposes them.
                </p>
                <ul className="mt-3 grid gap-2">
                  {intel.data.holders.slice(0, 10).map((row) => (
                    <li key={row.tokenAccount} className="grid grid-cols-[1fr_auto] gap-2 text-sm">
                      <div className="min-w-0">
                        <div className="truncate font-mono text-xs">{row.owner ? short(row.owner, 6, 6) : "owner unknown"}</div>
                        <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-line">
                          <div className="h-full bg-cyan" style={{ width: `${Math.min(100, row.pct ?? 0)}%` }} />
                        </div>
                      </div>
                      <div className="text-right font-mono text-xs">
                        <div>{row.pct == null ? "—" : `${row.pct.toFixed(2)}%`}</div>
                        <div className="text-faint">{row.tags.join(" ") || "wallet"}</div>
                      </div>
                    </li>
                  ))}
                </ul>
                {intel.data.externalNotes.length ? (
                  <div className="mt-4">
                    <h3 className="text-sm font-semibold">External notes</h3>
                    <p className="text-xs text-faint">Shown as provider text. They do not replace the SOLSCAN score.</p>
                    <ul className="mt-2 grid gap-2 text-sm text-muted">
                      {intel.data.externalNotes.map((note) => (
                        <li key={note.name}>
                          {note.name} ({note.level}): {note.description}
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </>
            )}
          </section>

          <section className="card p-4">
            <h2 className="text-base font-semibold">Liquidity</h2>
            {!market.data?.ok ? (
              <p className="mt-2 text-sm text-amber">Market feed unavailable. {market.data?.error ?? ""}</p>
            ) : !market.data.best ? (
              <p className="mt-2 text-sm text-muted">No indexed Solana pool. That is not proof a private pool is absent.</p>
            ) : (
              <div className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
                <Fact label="Dex" value={`${market.data.best.dex} / ${market.data.best.quoteSymbol}`} />
                <Fact label="Price" value={market.data.best.priceUsd == null ? "Unknown" : `$${market.data.best.priceUsd}`} />
                <Fact label="Liquidity" value={usd(market.data.best.liquidityUsd)} />
                <Fact label="24h volume" value={usd(market.data.best.volumeH24)} />
                <Fact label="24h change" value={market.data.best.priceChangeH24 == null ? "Unknown" : `${market.data.best.priceChangeH24.toFixed(2)}%`} />
                <Fact label="Buys / sells" value={`${market.data.best.buysH24 ?? "unknown"} / ${market.data.best.sellsH24 ?? "unknown"}`} />
                <a className="text-cyan" href={market.data.best.url} target="_blank" rel="noreferrer">
                  Open pair on DexScreener
                </a>
              </div>
            )}
            {intel.data?.ok ? (
              <p className="mt-3 text-xs text-faint">
                RugCheck indexed {intel.data.marketCount ?? "an unknown number of"} markets
                {intel.data.launchpad ? ` · launchpad ${intel.data.launchpad}` : ""}. LP lock {intel.data.lpLockedPct == null ? "UNKNOWN" : `${intel.data.lpLockedPct.toFixed(1)}%`}.
              </p>
            ) : null}
          </section>

          <section className="card p-4">
            <h2 className="text-base font-semibold">Recent mint transactions</h2>
            <p className="mt-2 text-sm text-muted">{activity.data?.note ?? activity.data?.error ?? "Loading the bounded signature window."}</p>
            <ul className="mt-3 grid gap-2">
              {(activity.data?.signatures ?? []).slice(0, 8).map((sig) => (
                <li key={sig.signature} className="flex items-center justify-between gap-3 text-xs">
                  <a className="truncate font-mono text-cyan" href={`https://explorer.solana.com/tx/${sig.signature}`} target="_blank" rel="noreferrer">
                    {short(sig.signature, 8, 6)}
                  </a>
                  <span className="text-faint">{sig.err ? "failed" : when(sig.blockTime)}</span>
                </li>
              ))}
            </ul>
          </section>

          {creator.data ? (
            <section className="card p-4">
              <h2 className="text-base font-semibold">Creator snapshot</h2>
              <p className="mt-2 break-all font-mono text-xs">{creator.data.address}</p>
              <p className="mt-2 text-sm text-muted">{creator.data.note}</p>
              <p className="mt-1 text-sm">SOL {creator.data.sol == null ? "Unknown" : creator.data.sol.toFixed(4)}</p>
              <Link to="/wallet" search={{ address: creator.data.address }} className="mt-3 inline-flex text-sm text-cyan">
                Open wallet forensics
              </Link>
            </section>
          ) : null}
        </>
      ) : null}
    </div>
  );
}

function mark(state: "idle" | "run" | "done", ok?: boolean) {
  if (state === "idle") return "wait";
  if (state === "run") return "run";
  return ok ? "ok" : "bad";
}

function StagePill({ status }: { status: string }) {
  const label = status === "ok" ? "Done" : status === "run" ? "Running" : status === "bad" ? "Unavailable" : "Waiting";
  const cls = status === "ok" ? "text-good" : status === "bad" ? "text-ember" : status === "run" ? "text-cyan" : "text-faint";
  return <span className={`font-mono text-xs ${cls}`}>{label}</span>;
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs text-faint">{label}</dt>
      <dd className="break-all font-mono text-sm">{value}</dd>
    </div>
  );
}

function showAuth(value: string | null | undefined) {
  if (value === undefined) return "UNKNOWN";
  if (value === null) return "Revoked";
  return value;
}

function tone(severity: string) {
  if (severity === "critical" || severity === "high") return "text-ember";
  if (severity === "moderate") return "text-amber";
  if (severity === "unknown") return "text-amber";
  if (severity === "info") return "text-cyan";
  return "text-good";
}

function ResolveCard({ result }: { result: ResolveResult }) {
  if (result.kind === "candidates") {
    return (
      <section className="card p-4">
        <h1 className="text-lg font-semibold">Pick a mint</h1>
        <p className="mt-1 text-sm text-muted">Name and signature searches can match more than one asset. Nothing was scored yet.</p>
        <ul className="mt-3 grid gap-2">
          {result.items.map((item) => (
            <li key={item.address}>
              <Link to="/scan" search={{ q: item.address }} className="flex items-center justify-between gap-3 rounded-xl border border-line px-3 py-3">
                <span>
                  <span className="font-semibold">{item.symbol}</span>
                  <span className="mt-1 block font-mono text-xs text-muted">{short(item.address, 6, 6)}</span>
                </span>
                <span className="text-xs text-faint">{item.liquidityUsd == null ? item.name : usd(item.liquidityUsd)}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    );
  }
  if (result.kind === "wallet") {
    return (
      <section className="card p-4">
        <h1 className="text-lg font-semibold">This address is not a mint</h1>
        <p className="mt-2 text-sm text-muted">{result.note}</p>
        <Link to="/wallet" search={{ address: result.address }} className="btn btn-primary mt-4">
          Open wallet forensics
        </Link>
      </section>
    );
  }
  if (result.kind === "token_account") {
    return (
      <section className="card p-4">
        <h1 className="text-lg font-semibold">Token account</h1>
        <p className="mt-2 text-sm text-muted">That address is a token account, not the mint itself.</p>
        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          <Link to="/scan" search={{ q: result.mint }} className="btn btn-primary">
            Scan the mint
          </Link>
          <Link to="/wallet" search={{ address: result.owner }} className="btn btn-ghost">
            Investigate the owner
          </Link>
        </div>
      </section>
    );
  }
  if (result.kind !== "not_found") return null;
  return (
    <section className="card p-4">
      <h1 className="text-lg font-semibold">No match</h1>
      <p className="mt-2 text-sm text-muted">{result.message}</p>
    </section>
  );
}

function Example({ q, label, to }: { q: string; label: string; to: "/scan" | "/nft" }) {
  if (to === "/nft") {
    return (
      <Link to="/nft" search={{ q }} className="btn btn-ghost">
        {label}
      </Link>
    );
  }
  return (
    <Link to="/scan" search={{ q }} className="btn btn-ghost">
      {label}
    </Link>
  );
}
