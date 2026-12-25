// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { GET as getHistory } from "@app/api/price/history/route";
import { GET as getPrice } from "@app/api/price/route";

const mocks = vi.hoisted(() => ({
  getSolPrice: vi.fn(),
  getSolPriceHistory: vi.fn(),
}));

vi.mock("@/services/market/sol-price", () => ({
  ...mocks,
  SOL_PRICE_FRESH_SECONDS: 60,
  SOL_PRICE_HISTORY_FRESH_SECONDS: 300,
}));

function request(path: string, ip = "203.0.113.80"): Request {
  return new Request(`http://localhost:3000${path}`, {
    headers: { "x-real-ip": ip },
  });
}

describe("price routes", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns the price and lets shared caches reuse it", async () => {
    mocks.getSolPrice.mockResolvedValue({ priceUsd: 60, change24h: 1 });

    const response = await getPrice(request("/api/price"));

    await expect(response.json()).resolves.toEqual({ priceUsd: 60, change24h: 1 });
    expect(response.headers.get("Cache-Control")).toBe(
      "public, max-age=30, s-maxage=60",
    );
  });

  it("answers 503 without caching or provider details when there is no price", async () => {
    mocks.getSolPrice.mockRejectedValue(new Error("Price provider responded 429."));

    const response = await getPrice(request("/api/price"));

    expect(response.status).toBe(503);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    await expect(response.json()).resolves.toEqual({
      error: "Preço do SOL indisponível no momento.",
    });
  });

  it("returns the history of a known period", async () => {
    const points = [{ time: 1, price: 10 }];
    mocks.getSolPriceHistory.mockResolvedValue(points);

    const response = await getHistory(request("/api/price/history?period=7D"));

    await expect(response.json()).resolves.toEqual({ points });
    expect(mocks.getSolPriceHistory).toHaveBeenCalledWith("7D");
  });

  it.each(["", "?period=2Y", "?period=toString"])(
    "rejects an unknown period (%s)",
    async (query) => {
      const response = await getHistory(request(`/api/price/history${query}`));

      expect(response.status).toBe(400);
      expect(mocks.getSolPriceHistory).not.toHaveBeenCalled();
    },
  );

  it("limits how often one visitor can ask", async () => {
    mocks.getSolPrice.mockResolvedValue({ priceUsd: 60, change24h: 1 });
    const ask = () => getPrice(request("/api/price", "203.0.113.81"));

    for (let index = 0; index < 120; index += 1) {
      expect((await ask()).status).toBe(200);
    }
    expect((await ask()).status).toBe(429);
  });
});
