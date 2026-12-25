// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { getFaucetAmountSol, getFaucetConfig } from "@/services/solana/faucet-config";

describe("faucet configuration", () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = { ...originalEnv };
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it("uses the default amount when nothing is configured", () => {
    delete process.env.FAUCET_AMOUNT_SOL;
    expect(getFaucetAmountSol()).toBe(0.08);
  });

  it("returns null for unusable amounts", () => {
    process.env.FAUCET_AMOUNT_SOL = "0";
    expect(getFaucetAmountSol()).toBeNull();

    process.env.FAUCET_AMOUNT_SOL = "not-a-number";
    expect(getFaucetAmountSol()).toBeNull();

    process.env.FAUCET_AMOUNT_SOL = "-1";
    expect(getFaucetAmountSol()).toBeNull();
  });

  it("resolves the full configuration", () => {
    process.env.SOLANA_DEVNET_RPC_URL = "https://devnet.example/rpc";
    process.env.FAUCET_SECRET_KEY = "secret";
    process.env.UPSTASH_REDIS_REST_URL = "https://redis.example.test";
    process.env.UPSTASH_REDIS_REST_TOKEN = "redis-token";
    process.env.FAUCET_AMOUNT_SOL = "0.5";

    expect(getFaucetConfig()).toEqual({
      rpcUrl: "https://devnet.example/rpc",
      secretKey: "secret",
      redisUrl: "https://redis.example.test",
      redisToken: "redis-token",
      amountSol: 0.5,
    });
  });

  it("fails closed when the RPC url is not configured", () => {
    delete process.env.SOLANA_DEVNET_RPC_URL;
    delete process.env.NEXT_PUBLIC_DEVNET_RPC_URL;
    process.env.FAUCET_SECRET_KEY = "secret";
    process.env.UPSTASH_REDIS_REST_URL = "https://redis.example.test";
    process.env.UPSTASH_REDIS_REST_TOKEN = "redis-token";

    expect(() => getFaucetConfig()).toThrow(
      "Faucet configuration is incomplete.",
    );
  });

  it("fails closed when Redis is not configured", () => {
    process.env.SOLANA_DEVNET_RPC_URL = "https://devnet.example/rpc";
    process.env.FAUCET_SECRET_KEY = "secret";
    delete process.env.UPSTASH_REDIS_REST_URL;
    delete process.env.UPSTASH_REDIS_REST_TOKEN;

    expect(() => getFaucetConfig()).toThrow(
      "Faucet configuration is incomplete.",
    );
  });
});
