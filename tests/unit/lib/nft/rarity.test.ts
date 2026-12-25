import { afterEach, describe, expect, it, vi } from "vitest";
import {
  fetchMagicEdenRarity,
  resolveNftRarity,
} from "@/lib/nft/rarity";

const MINT = "13UdyeAQQk4sHLtJQUHgDLt13HkZBYC2QWSHGAALDnWo";

function jsonResponse(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { "content-type": "application/json" },
  });
}

function stubFetch(
  handler: (url: string) => Response | Promise<Response>,
): ReturnType<typeof vi.fn> {
  const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
    return handler(String(input));
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

describe("fetchMagicEdenRarity", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("uses the Magic Eden instant rank first", async () => {
    stubFetch(() =>
      jsonResponse([
        {
          tokenMint: MINT,
          rarity: {
            meInstant: { rank: 8422 },
            moonrank: { rank: 8413 },
            howrare: { rank: 9028 },
          },
        },
      ]),
    );

    await expect(fetchMagicEdenRarity(MINT)).resolves.toEqual({
      rank: 8422,
      total: null,
      source: "ME",
    });
  });

  it("falls back to MoonRank and HowRare", async () => {
    stubFetch(() =>
      jsonResponse([
        {
          tokenMint: MINT,
          rarity: {
            moonrank: { rank: 8413 },
            howrare: { rank: 9028 },
          },
        },
      ]),
    );

    await expect(fetchMagicEdenRarity(MINT)).resolves.toEqual({
      rank: 8413,
      total: null,
      source: "MoonRank",
    });

    stubFetch(() =>
      jsonResponse([
        {
          tokenMint: MINT,
          rarity: {
            howrare: { rank: 9028 },
          },
        },
      ]),
    );

    await expect(fetchMagicEdenRarity(MINT)).resolves.toEqual({
      rank: 9028,
      total: null,
      source: "HowRare",
    });
  });

  it("returns null for unlisted tokens and listings without rarity", async () => {
    stubFetch(() => jsonResponse([]));
    await expect(fetchMagicEdenRarity(MINT)).resolves.toBeNull();

    stubFetch(() => jsonResponse([{ tokenMint: MINT, rarity: {} }]));
    await expect(fetchMagicEdenRarity(MINT)).resolves.toBeNull();
  });

  it("throws on Magic Eden errors instead of treating them as unlisted", async () => {
    stubFetch(() => jsonResponse({ error: "rate limited" }, 429));

    await expect(fetchMagicEdenRarity(MINT)).rejects.toThrow(
      "Magic Eden respondeu 429.",
    );
  });
});

describe("resolveNftRarity", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("uses the computed fallback when the token is not listed", async () => {
    stubFetch((url) => {
      if (url.includes("api-mainnet.magiceden.dev")) {
        return jsonResponse([]);
      }
      if (url.includes("/api/nft/rarity")) {
        return jsonResponse({ rank: 8417, total: 9968 });
      }
      return jsonResponse({ error: "unexpected" }, 500);
    });

    await expect(resolveNftRarity(MINT, "mainnet-beta")).resolves.toEqual({
      rank: 8417,
      total: 9968,
      source: "",
    });
  });

  it("uses the computed fallback when Magic Eden is rate limited", async () => {
    stubFetch((url) => {
      if (url.includes("api-mainnet.magiceden.dev")) {
        return jsonResponse({ error: "rate limited" }, 429);
      }
      if (url.includes("/api/nft/rarity")) {
        return jsonResponse({ rank: 8417, total: 9968 });
      }
      return jsonResponse({ error: "unexpected" }, 500);
    });

    await expect(resolveNftRarity(MINT, "mainnet-beta")).resolves.toEqual({
      rank: 8417,
      total: 9968,
      source: "",
    });
  });

  it("does not resolve rarity outside mainnet", async () => {
    const fetchMock = stubFetch(() => jsonResponse([]));

    await expect(resolveNftRarity(MINT, "devnet")).resolves.toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("rejects when both the listing and the fallback fail", async () => {
    stubFetch((url) => {
      if (url.includes("api-mainnet.magiceden.dev")) {
        return jsonResponse({ error: "rate limited" }, 429);
      }
      if (url.includes("/api/nft/rarity")) {
        return jsonResponse({ error: "unavailable" }, 502);
      }
      return jsonResponse({ error: "unexpected" }, 500);
    });

    await expect(resolveNftRarity(MINT, "mainnet-beta")).rejects.toThrow(
      "Magic Eden respondeu 429.",
    );
  });
});
