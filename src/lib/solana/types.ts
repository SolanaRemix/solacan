export type RiskCategory =
  | "contract"
  | "authority"
  | "liquidity"
  | "holders"
  | "developer"
  | "walletHistory"
  | "trading"
  | "metadata"
  | "threat";

export type Severity = "info" | "low" | "moderate" | "high" | "critical" | "unknown";

export type Indicator = {
  id: string;
  category: RiskCategory;
  title: string;
  detection: string;
  evidence: string;
  severity: Severity;
  confidence: number;
  source: string;
  checkedAt: string;
  action: string;
  impact: number;
};

export type CategoryScore = {
  id: RiskCategory;
  label: string;
  status: "scored" | "unknown";
  score: number | null;
};

export type ScoreReport = {
  status: "scored" | "partial" | "insufficient";
  value: number | null;
  classification: string;
  confidence: number;
  disclaimer: string;
  categories: CategoryScore[];
  indicators: Indicator[];
};

export type ExtensionFact = {
  name: string;
  summary: string;
  concern: "none" | "watch" | "high";
};

export type MintCore = {
  ok: boolean;
  error?: string;
  mint: string;
  slot: number | null;
  program: "spl-token" | "token-2022" | "unknown";
  programId: string | null;
  decimals: number | null;
  supplyRaw: string | null;
  supplyUi: string | null;
  mintAuthority: string | null | undefined;
  freezeAuthority: string | null | undefined;
  isInitialized: boolean | null;
  extensions: ExtensionFact[];
  metadata: {
    status: "ok" | "missing" | "unparsed" | "unavailable";
    source?: string;
    name?: string;
    symbol?: string;
    uri?: string;
    image?: string;
    description?: string;
    updateAuthority?: string | null;
    mutable?: boolean | null;
    sellerFeeBps?: number | null;
    creators?: { address: string; verified: boolean; share: number }[];
    collection?: { key: string; verified: boolean } | null;
    error?: string;
  };
  recognized: { symbol: string; name: string; issuer: string } | null;
  checkedAt: string;
  endpoint: string | null;
};

export type HolderRow = {
  tokenAccount: string;
  owner: string | null;
  uiAmount: string;
  pct: number | null;
  tags: string[];
};

export type MintIntel = {
  ok: boolean;
  error?: string;
  source: string;
  checkedAt: string;
  totalHolders: number | null;
  holders: HolderRow[];
  top1Pct: number | null;
  top10Pct: number | null;
  creator: string | null;
  creatorPct: number | null;
  rugged: boolean | null;
  externalNotes: { name: string; level: string; description: string }[];
  marketCount: number | null;
  marketTypes: { type: string; count: number }[];
  lpLockedPct: number | null;
  launchpad: string | null;
  graphInsiders: number | null;
  mintAuthority: string | null | undefined;
  freezeAuthority: string | null | undefined;
};

export type MarketPair = {
  dex: string;
  pairAddress: string;
  quoteSymbol: string;
  priceUsd: number | null;
  liquidityUsd: number | null;
  volumeH24: number | null;
  priceChangeH24: number | null;
  buysH24: number | null;
  sellsH24: number | null;
  pairCreatedAt: number | null;
  url: string;
};

export type MintMarket = {
  ok: boolean;
  error?: string;
  source: string;
  checkedAt: string;
  pairs: MarketPair[];
  best: MarketPair | null;
};

export type SigRow = {
  signature: string;
  slot: number | null;
  blockTime: number | null;
  err: boolean;
};

export type MintActivity = {
  ok: boolean;
  error?: string;
  source: string;
  checkedAt: string;
  limit: number;
  returned: number;
  note: string;
  signatures: SigRow[];
};

export type CreatorProfile = {
  ok: boolean;
  address: string;
  error?: string;
  sol: number | null;
  signatures: SigRow[];
  note: string;
  checkedAt: string;
};

export type ScoreInput = {
  core: MintCore | null;
  intel: MintIntel | null;
  market: MintMarket | null;
  activity: MintActivity | null;
  creator: CreatorProfile | null;
};

export type Candidate = {
  address: string;
  symbol: string;
  name: string;
  liquidityUsd: number | null;
};

export type ResolveResult =
  | { kind: "mint"; address: string }
  | { kind: "wallet"; address: string; accountOwner: string | null; note: string }
  | { kind: "token_account"; owner: string; mint: string }
  | { kind: "candidates"; query: string; items: Candidate[] }
  | { kind: "not_found"; query: string; message: string };

export type WalletHolding = {
  mint: string;
  raw: string;
  decimals: number | null;
  uiAmount: string | null;
  program: "spl-token" | "token-2022";
  mintAuthority: string | null | undefined;
  freezeAuthority: string | null | undefined;
  recognized: boolean;
};

export type EmptyAccount = {
  pubkey: string;
  lamports: number;
  programId: string;
  program: "spl-token" | "token-2022";
  mint: string;
};

export type WalletReport = {
  address: string;
  ok: boolean;
  error?: string;
  checkedAt: string;
  sol: number | null;
  slot: number | null;
  accountOwner: string | null;
  holdings: WalletHolding[];
  nonZeroCount: number | null;
  holdingsTruncated: boolean;
  tokenAccountCount: number | null;
  emptyAccounts: EmptyAccount[];
  emptyCount: number;
  emptyTruncated: boolean;
  recoverableLamports: number;
  signatures: SigRow[];
  historyNote: string;
  programTrace: "unknown";
  recommendations: { id: string; title: string; detail: string; tone: "info" | "watch" | "good" }[];
  sources: { name: string; status: "ok" | "unavailable"; detail?: string }[];
};

export type RadarItem = {
  address: string;
  url: string;
  icon: string | null;
  description: string | null;
  feed: "profile" | "boost";
};

export type HealthReport = {
  checkedAt: string;
  rpc: { ok: boolean; slot: number | null; endpoint: string | null; error?: string };
  dexscreener: { ok: boolean; error?: string };
  rugcheck: { ok: boolean; error?: string };
};

export type CleanupPlan = {
  ok: boolean;
  error?: string;
  owner: string;
  accounts: { pubkey: string; programId: string; lamports: number; mint: string }[];
  rejected: { pubkey: string; reason: string }[];
  recoverableLamports: number;
  serviceFeeLamports: number;
  networkFeeLamports: number;
  netLamports: number;
  feeWallet: string | null;
  blockhash: string | null;
  lastValidBlockHeight: number | null;
  simulation: { ok: boolean; err: string | null; logs: string[] } | null;
};

export type SubmitResult = {
  ok: boolean;
  signature?: string;
  confirmation?: string;
  error?: string;
};

export type NftVerdict = {
  applies: boolean;
  band: "hold" | "review" | "high";
  title: string;
  explanation: string;
};
