import { describe, expect, it } from "vitest";
import {
  formatLamportsToSol,
  parseSolAmount,
  shortenAddress,
} from "@/lib/solana/format";

describe("Formatting utilities", () => {
  describe("shortenAddress", () => {
    it("shortens a long address correctly", () => {
      const address = "7XwUMwY2Z2w7xXwUMwY2Z2w7xXwUMwY2Z2w7xXwUMwY2";
      expect(shortenAddress(address)).toBe("7XwU...MwY2");
    });

    it("returns the same address when it is too short", () => {
      expect(shortenAddress("abc")).toBe("abc");
    });

    it("supports a custom amount of characters and ellipsis", () => {
      const address = "7XwUMwY2Z2w7xXwUMwY2Z2w7xXwUMwY2Z2w7xXwUMwY2";
      expect(shortenAddress(address, 6)).toBe("7XwUMw...wUMwY2");
      expect(shortenAddress(address, 4, "…")).toBe("7XwU…MwY2");
    });
  });

  describe("parseSolAmount", () => {
    it.each([
      ["0,5", 0.5],
      ["0.5", 0.5],
      [",5", 0.5],
      ["2", 2],
      ["1.234,56", 1234.56],
      ["0,000000001", 0.000000001],
      [" 1,5 SOL ", 1.5],
    ])("reads %s", (text, amount) => {
      expect(parseSolAmount(text)).toBe(amount);
    });

    it.each(["", ",", "abc", "-1", "1e5", "0x10", "1,234.56", "1,2,3", "1.2.3"])(
      "refuses to guess %s",
      (text) => {
        expect(parseSolAmount(text)).toBeNull();
      },
    );
  });

  describe("formatLamportsToSol", () => {
    it("formats lamports correctly", () => {
      expect(formatLamportsToSol(1_500_000_000)).toBe("1,5");
      expect(formatLamportsToSol(100_000_000)).toBe("0,1");
    });
  });
});
