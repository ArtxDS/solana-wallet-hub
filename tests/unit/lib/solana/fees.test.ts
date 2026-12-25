import { describe, expect, it } from "vitest";
import { averageFeeLamports } from "@/lib/solana/fees";

describe("averageFeeLamports", () => {
  it("falls back to the base fee without priority fee samples", () => {
    expect(averageFeeLamports([])).toBe(5000);
  });

  it("converts micro-lamports per compute unit into lamports", () => {
    expect(
      averageFeeLamports([{ prioritizationFee: 0 }, { prioritizationFee: 20_000 }]),
    ).toBe(7000);
  });
});
