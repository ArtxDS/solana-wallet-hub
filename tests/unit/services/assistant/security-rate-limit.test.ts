import { describe, expect, it, vi } from "vitest";
import { checkAssistantRateLimit } from "@/services/assistant/security/rate-limit";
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

describe("checkAssistantRateLimit", () => {
  isolateEnv();

  it("allows requests when optional Redis credentials are missing", async () => {
    delete process.env.UPSTASH_REDIS_REST_URL;
    delete process.env.UPSTASH_REDIS_REST_TOKEN;

    await expect(
      checkAssistantRateLimit(new Request("https://example.test")),
    ).resolves.toBe(true);
    expect(redisMock.limit).not.toHaveBeenCalled();
  });

  it("rejects a request when Upstash reports the limit was exceeded", async () => {
    process.env.UPSTASH_REDIS_REST_URL = "https://redis.example.test";
    process.env.UPSTASH_REDIS_REST_TOKEN = "test-token";
    redisMock.limit.mockResolvedValue({ success: false });

    await expect(
      checkAssistantRateLimit(
        new Request("https://example.test", {
          headers: { "x-real-ip": "203.0.113.8" },
        }),
      ),
    ).resolves.toBe(false);
    expect(redisMock.limit).toHaveBeenCalledWith("203.0.113.8");
  });
});
