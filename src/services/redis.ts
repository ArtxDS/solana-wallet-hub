import "server-only";
import { Redis } from "@upstash/redis";

export type RedisCredentials = {
  url: string;
  token: string;
};

export function getRedisCredentials(): RedisCredentials | null {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;

  return { url, token };
}

export function createRedisClient(): Redis | null {
  const credentials = getRedisCredentials();
  if (!credentials) return null;

  return new Redis({
    url: credentials.url,
    token: credentials.token,
  });
}
