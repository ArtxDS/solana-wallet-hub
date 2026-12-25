import "server-only";
import { createRedisClient } from "@/services/redis";

export type WalletSession = {
  address: string;
  network: "devnet" | "mainnet-beta";
};

export async function consumeWalletAuthNonce(
  address: string,
  network: string,
  nonce: string,
  ttlSeconds: number,
): Promise<boolean> {
  if (!Number.isFinite(ttlSeconds) || ttlSeconds <= 0) return false;

  const redis = createRedisClient();
  if (!redis) return false;

  const key = `solana-wallet-auth:nonce:${address}:${network}:${nonce}`;
  const result = await redis.set(key, "1", { ex: ttlSeconds, nx: true });
  return result === "OK";
}

export async function createWalletSession(
  address: string,
  network: "devnet" | "mainnet-beta",
  ttlSeconds: number,
): Promise<string | null> {
  if (!Number.isFinite(ttlSeconds) || ttlSeconds <= 0) return null;

  const redis = createRedisClient();
  if (!redis) return null;

  const sessionId = crypto.randomUUID();
  const result = await redis.set(
    `solana-wallet-session:${sessionId}`,
    JSON.stringify({ address, network }),
    { ex: ttlSeconds, nx: true },
  );
  return result === "OK" ? sessionId : null;
}

export async function getWalletSession(
  sessionId: string,
): Promise<WalletSession | null> {
  if (!sessionId) return null;

  const redis = createRedisClient();
  if (!redis) return null;

  const value = await redis.get<string>(`solana-wallet-session:${sessionId}`);
  if (!value) return null;

  try {
    const parsed = typeof value === "string" ? JSON.parse(value) : value;
    if (
      parsed &&
      typeof parsed === "object" &&
      typeof (parsed as { address?: unknown }).address === "string" &&
      ((parsed as { network?: unknown }).network === "devnet" ||
        (parsed as { network?: unknown }).network === "mainnet-beta")
    ) {
      return {
        address: (parsed as { address: string }).address,
        network: (parsed as { network: "devnet" | "mainnet-beta" }).network,
      };
    }
  } catch {
    return null;
  }
  return null;
}
