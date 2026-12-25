// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from "vitest";
import { Keypair } from "@solana/web3.js";
import { getBalanceSol } from "@/services/solana/balance";
import { getRecentTransactions } from "@/services/solana/history";

const mockGetBalance = vi.fn();
const mockGetSignatures = vi.fn();
const mockGetParsedTransactions = vi.fn();

vi.mock("@solana/web3.js", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@solana/web3.js")>();
  return {
    ...actual,
    Connection: vi.fn().mockImplementation(function () {
      return {
        getBalance: mockGetBalance,
        getSignaturesForAddress: mockGetSignatures,
        getParsedTransactions: mockGetParsedTransactions,
      };
    }),
  };
});

describe("Server-side balance & history", () => {
  const address = Keypair.generate().publicKey.toBase58();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("getBalanceSol", () => {
    it("converts lamports to SOL correctly", async () => {
      mockGetBalance.mockResolvedValueOnce(1_500_000_000);
      const balance = await getBalanceSol("http://localhost:8899", address);
      expect(balance).toBe(1.5);
    });

    it("returns 0 for empty account", async () => {
      mockGetBalance.mockResolvedValueOnce(0);
      const balance = await getBalanceSol("http://localhost:8899", address);
      expect(balance).toBe(0);
    });
  });

  describe("getRecentTransactions", () => {
    it("returns empty array if no signatures found", async () => {
      mockGetSignatures.mockResolvedValueOnce([]);
      const txs = await getRecentTransactions("http://localhost:8899", address, 5);
      expect(txs).toEqual([]);
    });

    it("maps transactions correctly", async () => {
      mockGetSignatures.mockResolvedValueOnce([
        { signature: "sig1", slot: 100, blockTime: 1700000000, err: null },
      ]);
      mockGetParsedTransactions.mockResolvedValueOnce([
        { slot: 100, blockTime: 1700000000, meta: { fee: 5000 } },
      ]);

      const txs = await getRecentTransactions("http://localhost:8899", address, 5);
      expect(txs).toHaveLength(1);
      expect(txs[0].signature).toBe("sig1");
      expect(txs[0].status).toBe("success");
      expect(txs[0].details).toBeDefined();
    });
  });
});

