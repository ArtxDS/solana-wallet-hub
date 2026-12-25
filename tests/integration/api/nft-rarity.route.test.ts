// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET } from "@app/api/nft/rarity/route";

const MINT = "13UdyeAQQk4sHLtJQUHgDLt13HkZBYC2QWSHGAALDnWo";

const mocks = vi.hoisted(() => ({
  getNftRarity: vi.fn(),
}));

vi.mock("@/services/solana/nft-rarity", () => ({
  getNftRarity: mocks.getNftRarity,
  NftRarityQueryError: class NftRarityQueryError extends Error {
    constructor(
      message: string,
      public readonly status: number,
    ) {
      super(message);
    }
  },
}));

function rarityRequest(params: string): Request {
  return new Request(`http://localhost:3000/api/nft/rarity?${params}`);
}

describe("GET /api/nft/rarity route", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getNftRarity.mockResolvedValue({ rank: 8417, total: 9968 });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("returns the computed rank with a shared cache policy", async () => {
    const response = await GET(
      rarityRequest(`mint=${MINT}&network=mainnet-beta`),
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      rank: 8417,
      total: 9968,
    });
    expect(response.headers.get("Cache-Control")).toContain("s-maxage=3600");
  });

  it("forwards the mint and network to the service", async () => {
    await GET(rarityRequest(`mint=${MINT}&network=mainnet-beta`));

    expect(mocks.getNftRarity).toHaveBeenCalledWith({
      mint: MINT,
      network: "mainnet-beta",
    });
  });

  it("returns an empty rank when rarity is unavailable", async () => {
    mocks.getNftRarity.mockResolvedValueOnce(null);

    const response = await GET(
      rarityRequest(`mint=${MINT}&network=mainnet-beta`),
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      rank: null,
      total: null,
    });
  });

  it("limits how often one visitor can ask", async () => {
    const ask = () =>
      GET(
        new Request("http://localhost:3000/api/nft/rarity?mint=x", {
          headers: { "x-real-ip": "203.0.113.50" },
        }),
      );
    for (let index = 0; index < 30; index += 1) {
      expect((await ask()).status).toBe(200);
    }

    expect((await ask()).status).toBe(429);
    expect(mocks.getNftRarity).toHaveBeenCalledTimes(30);
  });

  it("maps validation errors to 400", async () => {
    const { NftRarityQueryError } = await import(
      "@/services/solana/nft-rarity"
    );
    mocks.getNftRarity.mockRejectedValueOnce(
      new NftRarityQueryError("Endereço de NFT inválido.", 400),
    );

    const response = await GET(rarityRequest("mint=x&network=mainnet-beta"));

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual({
      error: "Endereço de NFT inválido.",
    });
    expect(response.headers.get("Cache-Control")).toBe("no-store");
  });

  it("maps upstream failures to 502", async () => {
    const { NftRarityQueryError } = await import(
      "@/services/solana/nft-rarity"
    );
    mocks.getNftRarity.mockRejectedValueOnce(
      new NftRarityQueryError("Não foi possível consultar a raridade.", 502),
    );

    const response = await GET(
      rarityRequest(`mint=${MINT}&network=mainnet-beta`),
    );

    expect(response.status).toBe(502);
    await expect(response.json()).resolves.toEqual({
      error: "Não foi possível consultar a raridade.",
    });
  });
});
