import "server-only";
import { Ratelimit } from "@upstash/ratelimit";
import type { Redis } from "@upstash/redis";
import type { PublicKey } from "@solana/web3.js";

export const FAUCET_COOLDOWN_SECONDS = 8 * 60 * 60;
export const FAUCET_IP_RATE_LIMIT_WINDOW = "1 h";
export const FAUCET_IP_RATE_LIMIT = 3;

export type FaucetCooldownReservation = {
  commit(): void;
  release(): Promise<void>;
};

export async function reserveFaucetCooldown(
  redis: Redis,
  recipient: PublicKey,
): Promise<FaucetCooldownReservation | null> {
  const cooldownKey = `solana-faucet:cooldown:${recipient.toBase58()}`;
  let reserved = false;

  const release = async () => {
    if (!reserved) return;
    reserved = false;
    try {
      await redis.del(cooldownKey);
    } catch {
    }
  };

  const cooldownResult = await redis.set(
    cooldownKey,
    new Date().toISOString(),
    { ex: FAUCET_COOLDOWN_SECONDS, nx: true },
  );

  if (cooldownResult !== "OK") return null;

  reserved = true;

  return {
    commit() {
      reserved = false;
    },
    release,
  };
}

export async function checkFaucetIpRateLimit(
  redis: Redis,
  ip: string,
): Promise<boolean> {
  const ipRateLimit = new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(
      FAUCET_IP_RATE_LIMIT,
      FAUCET_IP_RATE_LIMIT_WINDOW,
    ),
    prefix: "solana-faucet:ip",
  });

  const result = await ipRateLimit.limit(ip);
  return result.success;
}
