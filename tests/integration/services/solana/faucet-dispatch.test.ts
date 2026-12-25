// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from "vitest";
import { Keypair, SendTransactionError } from "@solana/web3.js";
import bs58 from "bs58";
import { dispatchFaucetSol, FaucetError } from "@/services/solana/faucet";

const mockGetBalance = vi.fn();
const mockSend = vi.fn();
const mockConfirm = vi.fn();

vi.mock("@solana/web3.js", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@solana/web3.js")>();
  return {
    ...actual,
    Connection: vi.fn().mockImplementation(function () {
      return {
        getBalance: mockGetBalance,
        getLatestBlockhash: vi.fn().mockResolvedValue({
          blockhash: "11111111111111111111111111111111",
          lastValidBlockHeight: 100,
        }),
        sendRawTransaction: mockSend,
        confirmTransaction: mockConfirm,
      };
    }),
  };
});

describe("dispatchFaucetSol", () => {
  const mockKeypair = Keypair.generate();
  const validSecretKey = bs58.encode(mockKeypair.secretKey);
  const recipient = Keypair.generate().publicKey;

  beforeEach(() => {
    vi.clearAllMocks();
    mockSend.mockResolvedValue("mock-tx-signature-123");
    mockConfirm.mockResolvedValue({ value: { err: null } });
  });

  it("throws INVALID_KEYPAIR if secret key is invalid", async () => {
    await expect(
      dispatchFaucetSol(recipient, {
        rpcUrl: "http://localhost:8899",
        secretKey: "invalid-key",
        amountSol: 0.08,
      }),
    ).rejects.toThrow(FaucetError);
  });

  it("throws BALANCE_TOO_HIGH if recipient has >= 0.5 SOL", async () => {
    mockGetBalance.mockResolvedValueOnce(500_000_000);

    await expect(
      dispatchFaucetSol(recipient, {
        rpcUrl: "http://localhost:8899",
        secretKey: validSecretKey,
        amountSol: 0.08,
      }),
    ).rejects.toThrow("Esta carteira já possui saldo suficiente para o faucet.");
  });

  it("throws FAUCET_LOW_FUNDS if faucet balance is insufficient", async () => {
    mockGetBalance.mockResolvedValueOnce(0);
    mockGetBalance.mockResolvedValueOnce(10_000_000);

    await expect(
      dispatchFaucetSol(recipient, {
        rpcUrl: "http://localhost:8899",
        secretKey: validSecretKey,
        amountSol: 0.08,
      }),
    ).rejects.toThrow("Faucet sem fundos no momento.");
  });

  it("successfully dispatches SOL when conditions are met", async () => {
    mockGetBalance.mockResolvedValueOnce(0);
    mockGetBalance.mockResolvedValueOnce(2_000_000_000);

    const result = await dispatchFaucetSol(recipient, {
      rpcUrl: "http://localhost:8899",
      secretKey: validSecretKey,
      amountSol: 0.08,
    });

    expect(result.signature).toBe("mock-tx-signature-123");
    expect(result.amount).toBe(0.08);
  });

  describe("when the send does not finish cleanly", () => {
    const dispatch = () =>
      dispatchFaucetSol(recipient, {
        rpcUrl: "http://localhost:8899",
        secretKey: validSecretKey,
        amountSol: 0.08,
      });

    beforeEach(() => {
      mockGetBalance.mockResolvedValueOnce(0).mockResolvedValueOnce(2_000_000_000);
    });

    it("reports a plain failure when the RPC rejects the transaction", async () => {
      mockSend.mockRejectedValue(
        new SendTransactionError({
          action: "simulate",
          signature: "",
          transactionMessage: "rejected",
        }),
      );
      await expect(dispatch()).rejects.toMatchObject({ code: "SEND_FAILED" });
    });

    it("reports a plain failure when the transaction fails on-chain", async () => {
      mockConfirm.mockResolvedValue({ value: { err: "InsufficientFundsForFee" } });
      await expect(dispatch()).rejects.toMatchObject({ code: "SEND_FAILED" });
    });

    it("reports an unknown outcome when the send or confirmation is cut off", async () => {
      mockSend.mockRejectedValueOnce(new Error("socket hang up"));
      await expect(dispatch()).rejects.toMatchObject({ code: "CONFIRMATION_UNKNOWN" });

      mockGetBalance.mockResolvedValueOnce(0).mockResolvedValueOnce(2_000_000_000);
      mockConfirm.mockRejectedValue(new Error("block height exceeded"));
      await expect(dispatch()).rejects.toMatchObject({ code: "CONFIRMATION_UNKNOWN" });
    });
  });
});
