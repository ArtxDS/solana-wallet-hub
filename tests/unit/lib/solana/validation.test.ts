import { describe, expect, it } from "vitest";
import {
  isDifferentAddress,
  isValidSolanaAddress,
  validateSolTransfer,
} from "@/lib/solana/validation";

describe("Validation utilities", () => {
  describe("isValidSolanaAddress", () => {
    it("returns true for a valid address", () => {
      expect(isValidSolanaAddress("11111111111111111111111111111111")).toBe(
        true,
      );
    });

    it("returns false for an invalid address", () => {
      expect(isValidSolanaAddress("not-an-address")).toBe(false);
      expect(isValidSolanaAddress("")).toBe(false);
    });
  });

  describe("isDifferentAddress", () => {
    it("returns true when the addresses differ", () => {
      expect(isDifferentAddress("A", "B")).toBe(true);
    });

    it("returns false when the addresses are equal", () => {
      expect(isDifferentAddress("A", "A")).toBe(false);
    });
  });

  describe("validateSolTransfer", () => {
    const fromAddress = "11111111111111111111111111111111";
    const toAddress = "So11111111111111111111111111111111111111112";

    it("accepts a valid transfer", () => {
      expect(
        validateSolTransfer({ to: toAddress, amountSol: 1, fromAddress }),
      ).toBeNull();
    });

    it("flags an invalid destination address", () => {
      expect(
        validateSolTransfer({ to: "not-an-address", amountSol: 1, fromAddress }),
      ).toBe("invalid_address");
    });

    it("flags a transfer to the source address", () => {
      expect(
        validateSolTransfer({ to: fromAddress, amountSol: 1, fromAddress }),
      ).toBe("same_address");
    });

    it("flags non positive and non finite amounts", () => {
      expect(
        validateSolTransfer({ to: toAddress, amountSol: 0, fromAddress }),
      ).toBe("invalid_amount");
      expect(
        validateSolTransfer({ to: toAddress, amountSol: -1, fromAddress }),
      ).toBe("invalid_amount");
      expect(
        validateSolTransfer({
          to: toAddress,
          amountSol: Number.NaN,
          fromAddress,
        }),
      ).toBe("invalid_amount");
    });

    it("flags an amount smaller than the smallest unit", () => {
      expect(
        validateSolTransfer({
          to: toAddress,
          amountSol: 0.0000000001,
          fromAddress,
        }),
      ).toBe("invalid_amount");
    });

    it("counts the network fee when the balance is known", () => {
      const send = (amountSol: number) =>
        validateSolTransfer({
          to: toAddress,
          amountSol,
          fromAddress,
          balanceSol: 1,
        });

      expect(send(0.999995)).toBeNull();
      expect(send(0.999996)).toBe("insufficient_balance");
    });

    it("ignores surrounding spaces on the destination", () => {
      expect(
        validateSolTransfer({ to: ` ${toAddress} `, amountSol: 1, fromAddress }),
      ).toBeNull();
    });
  });
});
