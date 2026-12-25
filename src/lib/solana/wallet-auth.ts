export const WALLET_AUTH_MAX_AGE_MS = 60 * 60 * 1000;
export const WALLET_AUTH_FUTURE_TOLERANCE_MS = 60 * 1000;
export const WALLET_AUTH_NONCE_TTL_SECONDS = Math.ceil((WALLET_AUTH_MAX_AGE_MS + WALLET_AUTH_FUTURE_TOLERANCE_MS) / 1000);

export type WalletAuthNetwork = "devnet" | "mainnet-beta";

export type WalletAuthPayload = {
  address: string;
  network: WalletAuthNetwork;
  message: string;
  signature: string;
  issuedAt: number;
  nonce: string;
};

export function createWalletAuthNonce(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export function buildWalletAuthMessage(
  address: string,
  network: WalletAuthNetwork,
  issuedAt: number,
  nonce: string,
): string {
  return [
    "Solana Wallet Hub Assistant",
    "Authentication request. This does not sign or send a transaction.",
    `Address: ${address}`,
    `Network: ${network}`,
    `Issued At: ${new Date(issuedAt).toISOString()}`,
    `Nonce: ${nonce}`,
  ].join("\n");
}
