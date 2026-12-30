import { create } from "zustand";
import { persist } from "zustand/middleware";

export type HistoryItem = {
  address: string;
  kind: "token" | "wallet" | "nft";
  label: string;
  score: number | null;
  band: string;
  at: number;
};

type Session = {
  wallet: string | null;
  walletName: string | null;
  manualAddress: string | null;
  history: HistoryItem[];
  setWallet: (wallet: string | null, walletName: string | null) => void;
  setManualAddress: (address: string | null) => void;
  remember: (item: HistoryItem) => void;
  clearHistory: () => void;
};

export const useSession = create<Session>()(
  persist(
    (set) => ({
      wallet: null,
      walletName: null,
      manualAddress: null,
      history: [],
      setWallet: (wallet, walletName) =>
        set((state) => ({
          wallet,
          walletName,
          manualAddress: wallet ? null : state.manualAddress,
        })),
      setManualAddress: (manualAddress) => set({ manualAddress }),
      remember: (item) =>
        set((state) => ({
          history: [item, ...state.history.filter((row) => row.address !== item.address)].slice(0, 12),
        })),
      clearHistory: () => set({ history: [] }),
    }),
    { name: "solscan.v1", skipHydration: true },
  ),
);
