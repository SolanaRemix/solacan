import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Shell } from "@/components/solscan/shell";
import { useSession } from "@/components/solscan/store";
import { fetchHealth } from "@/lib/solana/api";
import { DENYLIST_MINTS, DENYLIST_WALLETS, FEE_WALLET, SERVICE_FEE_LAMPORTS } from "@/lib/solana/known";
import type { HealthReport } from "@/lib/solana/types";

export const Route = createFileRoute("/admin")({ component: AdminPage });

function AdminPage() {
  const history = useSession((s) => s.history);
  const [health, setHealth] = useState<HealthReport | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void useSession.persist.rehydrate();
    void fetchHealth()
      .then(setHealth)
      .catch((err: unknown) => setError(err instanceof Error ? err.message : "Health check failed"));
  }, []);

  const tokens = history.filter((item) => item.kind !== "wallet").length;
  const wallets = history.filter((item) => item.kind === "wallet").length;

  return (
    <Shell>
      <p className="kicker">Operator status</p>
      <h1 className="mt-2 text-2xl font-semibold">Not an authenticated admin console</h1>
      <p className="mt-2 max-w-xl text-sm text-muted">
        Account sign-in and server-side role checks are not enabled. Fee, denylist, and user-count controls stay read-only so a public page cannot retarget fees.
      </p>
      {error ? <p className="mt-3 text-sm text-ember">{error}</p> : null}
      <section className="mt-4 grid gap-3 sm:grid-cols-3">
        <Tile label="RPC" value={health?.rpc.ok ? `Slot ${health.rpc.slot}` : "Down"} />
        <Tile label="DexScreener" value={health?.dexscreener.ok ? "Up" : "Down"} />
        <Tile label="RugCheck" value={health?.rugcheck.ok ? "Up" : "Down"} />
        <Tile label="Scans on this device" value={String(tokens)} />
        <Tile label="Wallet scans here" value={String(wallets)} />
        <Tile label="Registered users" value="UNKNOWN" />
      </section>
      <section className="card mt-4 p-4 text-sm text-muted">
        <h2 className="font-semibold text-fg">Blocked controls</h2>
        <ul className="mt-2 grid gap-2">
          <li>Role-based admin access: blocked. There is no signed-in operator role.</li>
          <li>Global user, revenue, and audit counters: blocked. No shared database is attached.</li>
          <li>Service fee editor: blocked. Fee is {SERVICE_FEE_LAMPORTS} lamports and the treasury is {FEE_WALLET ?? "unset"}.</li>
          <li>Threat list editor: blocked. Embedded mints {DENYLIST_MINTS.length}, wallets {DENYLIST_WALLETS.length}.</li>
        </ul>
        <p className="mt-3">Device scan counts above are local browser history, not platform analytics.</p>
      </section>
    </Shell>
  );
}

function Tile({ label, value }: { label: string; value: string }) {
  return (
    <div className="card px-3 py-3">
      <div className="text-xs text-faint">{label}</div>
      <div className="mt-1 text-sm font-semibold">{value}</div>
    </div>
  );
}
