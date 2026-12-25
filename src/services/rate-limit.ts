import "server-only";
import { Ratelimit } from "@upstash/ratelimit";
import { createRedisClient } from "@/services/redis";
import { getRequestIp } from "@/utils/request-ip";

export const RATE_LIMIT_MESSAGE =
  "Muitas solicitações. Tente novamente em instantes.";

export type RateLimitPolicy = {
  name: string;
  limit: number;
  windowSeconds: number;
};

const MAX_TRACKED_KEYS = 10_000;
const counters = new Map<string, { count: number; resetAt: number }>();

function makeRoom(now: number): void {
  if (counters.size < MAX_TRACKED_KEYS) return;

  for (const [key, counter] of counters) {
    if (counter.resetAt <= now) counters.delete(key);
  }
  if (counters.size >= MAX_TRACKED_KEYS) {
    counters.delete(counters.keys().next().value!);
  }
}

// Counts in this server instance only. Free, so it suits high-volume routes.
export function consumeLocalLimit(
  request: Request,
  { name, limit, windowSeconds }: RateLimitPolicy,
  cost = 1,
): boolean {
  const now = Date.now();
  const key = `${name}:${getRequestIp(request)}`;
  const current = counters.get(key);

  if (!current || current.resetAt <= now) {
    makeRoom(now);
    counters.set(key, { count: cost, resetAt: now + windowSeconds * 1000 });
    return cost <= limit;
  }

  current.count += cost;
  return current.count <= limit;
}

// Counts across every instance through Redis, on top of the local limit. When
// Redis is missing or down the local limit still applies.
export async function consumeSharedLimit(
  request: Request,
  policy: RateLimitPolicy,
): Promise<boolean> {
  if (!consumeLocalLimit(request, policy)) return false;

  const redis = createRedisClient();
  if (!redis) return true;

  try {
    const limiter = new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(
        policy.limit,
        `${policy.windowSeconds} s`,
      ),
      prefix: `solana-${policy.name}:ip`,
    });
    const { success } = await limiter.limit(getRequestIp(request));
    return success;
  } catch {
    return true;
  }
}
