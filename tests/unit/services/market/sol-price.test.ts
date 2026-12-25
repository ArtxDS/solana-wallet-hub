import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SOL_MINT_ADDRESS } from "@/lib/consts";

const JUPITER = "lite-api.jup.ag";
const COINGECKO = "api.coingecko.com";

const providers = {
  jupiter: vi.fn<() => Response>(),
  coingecko: vi.fn<() => Response>(),
};

function jupiterPrice(usdPrice: number, priceChange24h = 1.5) {
  return Response.json({ [SOL_MINT_ADDRESS]: { usdPrice, priceChange24h } });
}

const tooMany = () => new Response(null, { status: 429 });

// A fresh module per test, because the service keeps its cache in memory.
async function loadService() {
  vi.resetModules();
  return import("@/services/market/sol-price");
}

describe("SOL price service", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    providers.jupiter.mockReset();
    providers.coingecko.mockReset();
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) => {
        const { host } = new URL(url);
        if (host === JUPITER) return providers.jupiter();
        if (host === COINGECKO) return providers.coingecko();
        throw new Error(`unexpected host ${host}`);
      }),
    );
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("asks the provider once for many visitors within a minute", async () => {
    providers.jupiter.mockImplementation(() => jupiterPrice(60));
    const { getSolPrice } = await loadService();

    const prices = await Promise.all(Array.from({ length: 50 }, getSolPrice));
    vi.advanceTimersByTime(59_000);
    await getSolPrice();

    expect(prices[49]).toEqual({ priceUsd: 60, change24h: 1.5 });
    expect(providers.jupiter).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(2_000);
    await getSolPrice();
    expect(providers.jupiter).toHaveBeenCalledTimes(2);
  });

  it("uses CoinGecko when Jupiter refuses the request", async () => {
    providers.jupiter.mockImplementation(tooMany);
    providers.coingecko.mockImplementation(() =>
      Response.json({ solana: { usd: 61, usd_24h_change: -2 } }),
    );
    const { getSolPrice } = await loadService();

    await expect(getSolPrice()).resolves.toEqual({
      priceUsd: 61,
      change24h: -2,
    });
  });

  it("uses CoinGecko when Jupiter answers without a price", async () => {
    providers.jupiter.mockImplementation(() => Response.json({}));
    providers.coingecko.mockImplementation(() =>
      Response.json({ solana: { usd: 61 } }),
    );
    const { getSolPrice } = await loadService();

    await expect(getSolPrice()).resolves.toEqual({
      priceUsd: 61,
      change24h: null,
    });
  });

  it("keeps the last price for ten minutes when both providers fail", async () => {
    providers.jupiter.mockImplementationOnce(() => jupiterPrice(60));
    providers.jupiter.mockImplementation(tooMany);
    providers.coingecko.mockImplementation(tooMany);
    const { getSolPrice } = await loadService();
    await getSolPrice();

    vi.advanceTimersByTime(9 * 60_000);
    await expect(getSolPrice()).resolves.toMatchObject({ priceUsd: 60 });

    vi.advanceTimersByTime(2 * 60_000);
    await expect(getSolPrice()).rejects.toThrow("429");
  });

  it("leaves the providers alone for a while after a failure", async () => {
    providers.jupiter.mockImplementation(tooMany);
    providers.coingecko.mockImplementation(tooMany);
    const { getSolPrice } = await loadService();

    await expect(getSolPrice()).rejects.toThrow();
    await expect(getSolPrice()).rejects.toThrow();
    expect(providers.jupiter).toHaveBeenCalledTimes(1);

    providers.jupiter.mockImplementation(() => jupiterPrice(62));
    vi.advanceTimersByTime(16_000);
    await expect(getSolPrice()).resolves.toMatchObject({ priceUsd: 62 });
  });

  it("caches the history of each period on its own", async () => {
    providers.coingecko.mockImplementation(() =>
      Response.json({ prices: [[1, 10], [2, 11], ["bad", 1], [3, null]] }),
    );
    const { getSolPriceHistory } = await loadService();

    await expect(getSolPriceHistory("1D")).resolves.toEqual([
      { time: 1, price: 10 },
      { time: 2, price: 11 },
    ]);
    await getSolPriceHistory("1D");
    await getSolPriceHistory("1A");

    const urls = vi.mocked(fetch).mock.calls.map(([url]) => String(url));
    expect(urls).toHaveLength(2);
    expect(urls[0]).toContain("days=1");
    expect(urls[1]).toContain("days=365");
  });
});
