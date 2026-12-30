import { createFileRoute } from "@tanstack/react-router";
import { ConnectPanel } from "@/components/solscan/connect-panel";
import { short } from "@/components/solscan/format";
import { PortfolioSummary } from "@/components/solscan/portfolio-view";
import { Shell } from "@/components/solscan/shell";
import { useSession } from "@/components/solscan/store";
import { usePortfolio } from "@/components/solscan/use-portfolio";
import { useWallet } from "@/components/solscan/use-wallet";

export const Route = createFileRoute("/")({ component: Home });

function Home() {
  const wallet = useSession((s) => s.wallet);
  const walletName = useSession((s) => s.walletName);
  const manual = useSession((s) => s.manualAddress);
  const setManual = useSession((s) => s.setManualAddress);
  const { disconnect } = useWallet();
  const address = manual ?? wallet;
  const scan = usePortfolio(address);
  const mode = manual ? "Read-only address" : walletName ? `Connected ${walletName}` : null;

  return (
    <Shell>
      <p className="kicker">SOLSCAN</p>
      <h1 className="mt-2 max-w-xl text-3xl font-semibold leading-tight">Your Solana portfolio. One connection.</h1>
      <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">
        Connect a wallet and SOLSCAN discovers the assets, prices, and risks. Missing data stays unknown. This is not the Solscan block explorer.
      </p>
      {address && mode ? (
        <div className="mt-4 flex items-center justify-between gap-3">
          <p className="min-w-0 text-sm text-muted">
            <span className="block text-xs uppercase tracking-wide text-cyan">{mode}</span>
            <span className="block truncate font-mono">{short(address, 6, 6)}</span>
          </p>
          <button
            type="button"
            className="btn btn-ghost shrink-0"
            onClick={() => {
              if (manual) setManual(null);
              else void disconnect();
            }}
          >
            Disconnect
          </button>
        </div>
      ) : null}
      {address ? (
        <PortfolioSummary report={scan.report} phase={scan.phase} error={scan.error} onRefresh={scan.refresh} compact />
      ) : (
        <ConnectPanel />
      )}
    </Shell>
  );
}
