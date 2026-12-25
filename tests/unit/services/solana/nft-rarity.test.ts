import { describe, expect, it } from "vitest";
import {
  computeRarityRanks,
  type DasAsset,
} from "@/services/solana/nft-rarity";

function asset(
  id: string,
  attributes: Array<[string, string]>,
): DasAsset {
  return {
    id,
    content: {
      metadata: {
        attributes: attributes.map(([traitType, value]) => ({
          trait_type: traitType,
          value,
        })),
      },
    },
  };
}

describe("computeRarityRanks", () => {
  it("ranks missing traits as rare instead of ignoring them", () => {
    const result = computeRarityRanks([
      asset("A", [
        ["background", "blue"],
        ["eyes", "laser"],
      ]),
      asset("B", [
        ["background", "blue"],
        ["eyes", "sleepy"],
      ]),
      asset("C", [
        ["background", "red"],
        ["eyes", "laser"],
      ]),
      asset("D", [
        ["background", "green"],
        ["eyes", "sleepy"],
      ]),
      asset("E", []),
    ]);

    expect(result?.total).toBe(5);
    expect(result?.ranks.get("E")).toBe(1);

    const aRank = result?.ranks.get("A") ?? 0;
    const cRank = result?.ranks.get("C") ?? 0;
    expect(cRank).toBeLessThan(aRank);
  });

  it("ignores assets without an id and returns null when nothing is rankable", () => {
    expect(
      computeRarityRanks([
        { content: { metadata: { attributes: [] } } },
      ]),
    ).toBeNull();
    expect(computeRarityRanks([])).toBeNull();
  });

  it("assigns a unique rank to every asset, including ties", () => {
    const result = computeRarityRanks([
      asset("A", [["background", "blue"]]),
      asset("B", [["background", "blue"]]),
      asset("C", [["background", "red"]]),
    ]);

    expect(new Set(result?.ranks.values()).size).toBe(3);
    expect(result?.ranks.get("C")).toBe(1);
  });
});
