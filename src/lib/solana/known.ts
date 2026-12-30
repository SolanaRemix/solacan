/** Recognized assets whose issuer authorities are expected. Not a safety guarantee. */
export const RECOGNIZED_MINTS: Record<string, { symbol: string; name: string; issuer: string }> = {
  EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v: {
    symbol: "USDC",
    name: "USD Coin",
    issuer: "Circle",
  },
  Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB: {
    symbol: "USDT",
    name: "USDT",
    issuer: "Tether",
  },
  So11111111111111111111111111111111111111112: {
    symbol: "wSOL",
    name: "Wrapped SOL",
    issuer: "Solana",
  },
  JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN: {
    symbol: "JUP",
    name: "Jupiter",
    issuer: "Jupiter",
  },
  DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263: {
    symbol: "BONK",
    name: "Bonk",
    issuer: "Bonk",
  },
  mSoLzYCxHdYgdzU16g5QSh3i5K3z3KZK7ytfqcJm7So: {
    symbol: "mSOL",
    name: "Marinade staked SOL",
    issuer: "Marinade",
  },
};

/**
 * Embedded denylist. Intentionally empty: invented "known scammer" addresses
 * would be false evidence. Operators can extend this only with sourced entries.
 */
export const DENYLIST_MINTS: readonly string[] = [];
export const DENYLIST_WALLETS: readonly string[] = [];

export const TOKEN_PROGRAM = "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA";
export const TOKEN_2022 = "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb";
export const METADATA_PROGRAM = "metaqbxxUerdq28cj1RbAWkYQm3ybzjb6a8bt518x1s";
export const SYSTEM_PROGRAM = "11111111111111111111111111111111";

export const SERVICE_FEE_LAMPORTS = 0;
export const NETWORK_FEE_LAMPORTS = 5_000;
export const MAX_CLOSE_PER_TX = 12;
export const FEE_WALLET: string | null = null;

export const SCORE_DISCLAIMER =
  "A high score means fewer risks were detected in the data we could read. It is not a guarantee of safety, legitimacy, or future value.";
