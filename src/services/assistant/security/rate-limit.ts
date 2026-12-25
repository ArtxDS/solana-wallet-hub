import { Ratelimit } from "@upstash/ratelimit";
import { createRedisClient } from "@/services/redis";
import { getRequestIp } from "@/utils/request-ip";

export const ASSISTANT_RATE_LIMIT = 10;
export const ASSISTANT_RATE_LIMIT_WINDOW = "1 m";

export async function checkAssistantRateLimit(request: Request): Promise<boolean> {
  const redis = createRedisClient();
  if (!redis) return true;

  const limiter = new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(
      ASSISTANT_RATE_LIMIT,
      ASSISTANT_RATE_LIMIT_WINDOW,
    ),
    prefix: "solana-assistant:ip",
  });
  const { success } = await limiter.limit(getRequestIp(request));
  return success;
}
