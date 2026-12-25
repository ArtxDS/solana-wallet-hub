import { describe, expect, it, vi } from "vitest";
import { consumeLocalLimit, consumeSharedLimit } from "@/services/rate-limit";
import { isolateEnv } from "@tests/support/env";
import { redisMock } from "@tests/support/mocks/redis";

vi.mock("@upstash/ratelimit", async () => {
  const { RatelimitMock } = await import("@tests/support/mocks/redis");
  return { Ratelimit: RatelimitMock };
});

vi.mock("@upstash/redis", async () => {
  const { RedisMock } = await import("@tests/support/mocks/redis");
  return { Redis: RedisMock };
});

function requestFrom(ip: string): Request {
  return new Request("https://example.test", { headers: { "x-real-ip": ip } });
}

describe("rate limits", () => {
  isolateEnv();

  it("counts each visitor separately and resets after the window", () => {
    vi.useFakeTimers();
    const policy = { name: "local", limit: 3, windowSeconds: 60 };

    expect(consumeLocalLimit(requestFrom("a"), policy, 2)).toBe(true);
    expect(consumeLocalLimit(requestFrom("a"), policy, 2)).toBe(false);
    expect(consumeLocalLimit(requestFrom("b"), policy)).toBe(true);

    vi.advanceTimersByTime(60_000);
    expect(consumeLocalLimit(requestFrom("a"), policy)).toBe(true);
    vi.useRealTimers();
  });

  it("follows Redis when it is configured and survives an outage", async () => {
    process.env.UPSTASH_REDIS_REST_URL = "https://redis.example.test";
    process.env.UPSTASH_REDIS_REST_TOKEN = "test-token";
    const policy = { name: "shared", limit: 2, windowSeconds: 60 };

    redisMock.limit.mockResolvedValueOnce({ success: false });
    await expect(consumeSharedLimit(requestFrom("a"), policy)).resolves.toBe(false);

    redisMock.limit.mockRejectedValue(new Error("redis down"));
    await expect(consumeSharedLimit(requestFrom("b"), policy)).resolves.toBe(true);
    await expect(consumeSharedLimit(requestFrom("b"), policy)).resolves.toBe(true);
    await expect(consumeSharedLimit(requestFrom("b"), policy)).resolves.toBe(false);
  });
});
