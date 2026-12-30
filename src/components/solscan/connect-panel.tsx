import { useEffect, useState } from "react";
import { looksLikeAddress } from "./format";
import { useSession } from "./store";
import { mobileWalletLinks, useWallet } from "./use-wallet";

export function ConnectPanel() {
  const { ready, choices, picking, busy, error, connect } = useWallet();
  const setManualAddress = useSession((s) => s.setManualAddress);
  const [draft, setDraft] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);
  const [narrow, setNarrow] = useState(false);
  const links = mobileWalletLinks();

  useEffect(() => {
    const query = window.matchMedia("(max-width: 767px)");
    const apply = () => setNarrow(query.matches);
    apply();
    query.addEventListener("change", apply);
    return () => query.removeEventListener("change", apply);
  }, []);

  function submitAddress(event: React.FormEvent) {
    event.preventDefault();
    const next = draft.trim();
    if (!looksLikeAddress(next)) {
      setLocalError("Enter a Solana public address. SOLSCAN will only read it.");
      return;
    }
    setLocalError(null);
    setManualAddress(next);
  }

  return (
    <section className="glass mt-5 p-4">
      <h2 className="text-lg font-semibold">Connect a wallet</h2>
      <p className="mt-1 text-sm leading-relaxed text-muted">
        Read-only. SOLSCAN never asks for a seed phrase, never signs unless you later approve a separate transaction, and never moves assets on connect.
      </p>
      {!ready ? <p className="mt-4 text-sm text-muted">Checking this browser…</p> : null}
      {picking || choices.length > 1 ? (
        <div className="mt-4 grid gap-2">
          {choices.map((name) => (
            <button key={name} type="button" className="btn btn-primary" disabled={busy} onClick={() => void connect(name)}>
              {busy ? "Waiting…" : `Connect ${name}`}
            </button>
          ))}
        </div>
      ) : (
        <button type="button" className="btn btn-primary mt-4 w-full" disabled={!ready || busy} onClick={() => void connect()}>
          {busy ? "Waiting for approval…" : "Connect wallet"}
        </button>
      )}
      {error ? <p className="mt-3 text-sm text-amber">{error}</p> : null}
      {narrow && links.length ? (
        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          {links.map((link) => (
            <a key={link.name} href={link.href} className="btn btn-ghost">
              {link.name}
            </a>
          ))}
        </div>
      ) : null}
      <form className="mt-5" onSubmit={submitAddress}>
        <label className="text-sm text-muted" htmlFor="public-address">
          Or scan a public address
        </label>
        <input
          id="public-address"
          className="field mt-2"
          value={draft}
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          placeholder="Public key only"
          onChange={(event) => setDraft(event.target.value)}
        />
        <button type="submit" className="btn btn-ghost mt-3 w-full">
          Scan this address
        </button>
        {localError ? <p className="mt-2 text-sm text-amber">{localError}</p> : null}
      </form>
    </section>
  );
}
