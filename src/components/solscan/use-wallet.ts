import { useEffect, useState } from "react";
import { useSession } from "./store";

type SolanaProvider = {
  isPhantom?: boolean;
  isSolflare?: boolean;
  publicKey?: { toString(): string } | null;
  connect: (opts?: { onlyIfTrusted?: boolean }) => Promise<{ publicKey: { toString(): string } }>;
  disconnect?: () => Promise<void>;
  signTransaction?: (tx: unknown) => Promise<{ serialize: () => Uint8Array }>;
};

export type WalletChoice = { name: string; provider: SolanaProvider };

function listProviders(): WalletChoice[] {
  if (typeof window === "undefined") return [];
  const w = window as Window & {
    solana?: SolanaProvider;
    solflare?: SolanaProvider;
    phantom?: { solana?: SolanaProvider };
    backpack?: SolanaProvider;
  };
  const out: WalletChoice[] = [];
  const phantom = w.phantom?.solana?.connect ? w.phantom.solana : w.solana?.isPhantom ? w.solana : null;
  if (phantom?.connect) out.push({ name: "Phantom", provider: phantom });
  if (w.solflare?.connect) out.push({ name: "Solflare", provider: w.solflare });
  if (w.backpack?.connect) out.push({ name: "Backpack", provider: w.backpack });
  if (!out.length && w.solana?.connect) out.push({ name: "Injected wallet", provider: w.solana });
  return out;
}

export function mobileWalletLinks() {
  if (typeof window === "undefined") return [];
  const url = encodeURIComponent(window.location.href);
  const ref = encodeURIComponent(window.location.origin);
  return [
    { name: "Open in Phantom", href: `https://phantom.app/ul/browse/${url}?ref=${ref}` },
    { name: "Open in Solflare", href: `https://solflare.com/ul/v1/browse/${url}?ref=${ref}` },
  ];
}

export function useWallet() {
  const wallet = useSession((s) => s.wallet);
  const walletName = useSession((s) => s.walletName);
  const setWallet = useSession((s) => s.setWallet);
  const [ready, setReady] = useState(false);
  const [choices, setChoices] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [picking, setPicking] = useState(false);

  useEffect(() => {
    void useSession.persist.rehydrate();
    setChoices(listProviders().map((item) => item.name));
    setReady(true);
  }, []);

  async function connect(name?: string) {
    setError(null);
    const found = listProviders();
    setChoices(found.map((item) => item.name));
    if (!found.length) {
      setError("No wallet is injected in this browser. Paste a public address for a read-only scan, or open SOLSCAN inside Phantom or Solflare.");
      return;
    }
    if (!name && found.length > 1) {
      setPicking(true);
      return;
    }
    const pick = found.find((item) => item.name === name) ?? found[0];
    setBusy(true);
    setPicking(false);
    try {
      const res = await pick.provider.connect();
      setWallet(res.publicKey.toString(), pick.name);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Wallet connection was rejected.");
    } finally {
      setBusy(false);
    }
  }

  async function disconnect() {
    const found = listProviders();
    try {
      await Promise.all(found.map((item) => item.provider.disconnect?.() ?? Promise.resolve()));
    } catch {
      /* the local session still clears */
    }
    setWallet(null, null);
  }

  return {
    ready,
    wallet,
    walletName,
    choices,
    picking,
    error,
    busy,
    connect,
    disconnect,
    provider: listProviders()[0]?.provider ?? null,
  };
}
