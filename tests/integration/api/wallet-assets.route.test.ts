// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { VALID_PUBLIC_KEY } from "@tests/support/fixtures/solana";
import { GET } from "@app/api/wallet/assets/route";

const mocks = vi.hoisted(() => ({
  listWalletAssets: vi.fn(),
}));

vi.mock("@/services/solana/wallet-assets", () => ({
  listWalletAssets: mocks.listWalletAssets,
  WalletAssetsQueryError: class WalletAssetsQueryError extends Error {
    constructor(
      message: string,
      readonly status: 400 | 502,
    ) {
      super(message);
    }
  },
}));


function assetsRequest(params: string): Request {
  return new Request(`http://localhost:3000/api/wallet/assets?${params}`);
}

describe("GET /api/wallet/assets route", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.listWalletAssets.mockResolvedValue({ assets: [], source: "das" });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("returns the assets with a private cache policy", async () => {
    const response = await GET(
      assetsRequest(`address=${VALID_PUBLIC_KEY}&network=devnet`),
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      assets: [],
      source: "das",
    });
    expect(response.headers.get("Cache-Control")).toBe("private, max-age=15");
  });

  it("forwards the query parameters to the service", async () => {
    await GET(assetsRequest(`address=${VALID_PUBLIC_KEY}&network=mainnet-beta`));

    expect(mocks.listWalletAssets).toHaveBeenCalledWith({
      address: VALID_PUBLIC_KEY,
      network: "mainnet-beta",
    });
  });

  it("limits how often one visitor can ask", async () => {
    const ask = () =>
      GET(
        new Request("http://localhost:3000/api/wallet/assets?address=x", {
          headers: { "x-real-ip": "203.0.113.51" },
        }),
      );
    for (let index = 0; index < 60; index += 1) {
      expect((await ask()).status).toBe(200);
    }

    expect((await ask()).status).toBe(429);
    expect(mocks.listWalletAssets).toHaveBeenCalledTimes(60);
  });

  it("maps query errors to their status and message", async () => {
    const { WalletAssetsQueryError } = await import(
      "@/services/solana/wallet-assets"
    );
    mocks.listWalletAssets.mockRejectedValueOnce(
      new WalletAssetsQueryError("Invalid wallet or network.", 400),
    );

    const response = await GET(assetsRequest("address=x&network=devnet"));

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual({
      error: "Invalid wallet or network.",
    });
  });
});
