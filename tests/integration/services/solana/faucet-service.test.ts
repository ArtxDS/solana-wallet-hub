import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Keypair } from "@solana/web3.js";
import { FaucetError } from "@/services/solana/faucet";
import {
  FAUCET_COOLDOWN_SECONDS,
  FaucetRequestError,
  requestFaucetSol,
} from "@/services/solana/faucet-service";
import { isolateEnv } from "@tests/support/env";
import { redisMock } from "@tests/support/mocks/redis";

const dispatchMock = vi.hoisted(() => vi.fn());

vi.mock("@upstash/redis", async () => {
  const { RedisMock } = await import("@tests/support/mocks/redis");
  return { Redis: RedisMock };
});

vi.mock("@upstash/ratelimit", async () => {
  const { RatelimitMock } = await import("@tests/support/mocks/redis");
  return { Ratelimit: RatelimitMock };
});

vi.mock("@/services/solana/faucet", () => ({
  dispatchFaucetSol: dispatchMock,
  FaucetError: class FaucetError extends Error {
    constructor(
      message: string,
      public readonly code: string,
    ) {
      super(message);
    }
  },
}));

describe("requestFaucetSol policy", () => {
  isolateEnv();

  const recipient = Keypair.generate().publicKey;

  beforeEach(() => {
    process.env = {
      ...process.env,
      SOLANA_DEVNET_RPC_URL: "https://devnet.example/rpc",
      FAUCET_SECRET_KEY: "server-secret",
      UPSTASH_REDIS_REST_URL: "https://redis.example.test",
      UPSTASH_REDIS_REST_TOKEN: "redis-token",
      FAUCET_AMOUNT_SOL: "0.08",
    };
    redisMock.set.mockResolvedValue("OK");
    redisMock.del.mockResolvedValue(1);
    redisMock.limit.mockResolvedValue({ success: true });
    dispatchMock.mockResolvedValue({ signature: "faucet-sig", amount: 0.08 });
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it("reserves the cooldown, applies the IP limit, and dispatches", async () => {
    await expect(requestFaucetSol(recipient, { ip: "203.0.113.4" })).resolves.toEqual({
      signature: "faucet-sig",
      amount: 0.08,
    });

    expect(redisMock.set).toHaveBeenCalledWith(
      `solana-faucet:cooldown:${recipient.toBase58()}`,
      expect.any(String),
      { ex: FAUCET_COOLDOWN_SECONDS, nx: true },
    );
    expect(redisMock.limit).toHaveBeenCalledWith("203.0.113.4");
    expect(dispatchMock).toHaveBeenCalledWith(
      recipient,
      {
        rpcUrl: "https://devnet.example/rpc",
        secretKey: "server-secret",
        amountSol: 0.08,
      },
      undefined,
    );
  });

  it("rejects duplicate recipients before dispatch", async () => {
    redisMock.set.mockResolvedValueOnce(null);

    await expect(requestFaucetSol(recipient, { ip: "203.0.113.4" })).rejects.toMatchObject({
      code: "COOLDOWN",
      status: 429,
    });
    expect(dispatchMock).not.toHaveBeenCalled();
  });

  it("releases the cooldown when the IP limit is exceeded", async () => {
    redisMock.limit.mockResolvedValueOnce({ success: false });

    await expect(requestFaucetSol(recipient, { ip: "203.0.113.4" })).rejects.toMatchObject({
      code: "IP_RATE_LIMIT",
      status: 429,
    });
    expect(redisMock.del).toHaveBeenCalledWith(
      `solana-faucet:cooldown:${recipient.toBase58()}`,
    );
  });

  it("maps faucet balance failures and releases the cooldown", async () => {
    dispatchMock.mockRejectedValueOnce(
      new FaucetError("balance too high", "BALANCE_TOO_HIGH"),
    );

    await expect(requestFaucetSol(recipient, { ip: "203.0.113.4" })).rejects.toMatchObject({
      code: "BALANCE_TOO_HIGH",
      status: 400,
    });
    expect(redisMock.del).toHaveBeenCalled();
  });

  it("keeps the cooldown when the payout could not be confirmed", async () => {
    dispatchMock.mockRejectedValueOnce(
      new FaucetError("not confirmed", "CONFIRMATION_UNKNOWN"),
    );

    await expect(requestFaucetSol(recipient, { ip: "203.0.113.4" })).rejects.toMatchObject({
      code: "CONFIRMATION_UNKNOWN",
      status: 504,
    });
    expect(redisMock.del).not.toHaveBeenCalled();
  });

  it("fails closed when Redis is not configured", async () => {
    delete process.env.UPSTASH_REDIS_REST_URL;

    await expect(requestFaucetSol(recipient, { ip: "203.0.113.4" })).rejects.toBeInstanceOf(
      FaucetRequestError,
    );
    expect(dispatchMock).not.toHaveBeenCalled();
  });
});
