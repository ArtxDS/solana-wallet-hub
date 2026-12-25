// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import { Connection, PublicKey, VersionedTransaction } from "@solana/web3.js";
import { getSolanaErrorUserMessage } from "@/lib/solana/errorMessages";
import {
  executeSolTransfer,
  fetchRecentTransactions,
  MAX_SUPPORTED_TRANSACTION_VERSION,
} from "@/lib/solana/transactions";

const fromPubkey = new PublicKey("11111111111111111111111111111111");
const toPubkey = new PublicKey("So11111111111111111111111111111111111111112");
const BLOCKHASH = toPubkey.toBase58();

function createConnectionMock() {
  return {
    getLatestBlockhash: vi.fn().mockResolvedValue({
      blockhash: BLOCKHASH,
      lastValidBlockHeight: 100,
    }),
    getFeeForMessage: vi.fn().mockResolvedValue({ value: 5000 }),
    simulateTransaction: vi.fn().mockResolvedValue({ value: { err: null } }),
    getBlockHeight: vi.fn().mockResolvedValue(50),
    getSignatureStatuses: vi.fn().mockResolvedValue({
      value: [{ err: null, confirmationStatus: "confirmed" }],
    }),
  } as unknown as Connection;
}

describe("fetchRecentTransactions", () => {
  it("requests the latest supported transaction version", async () => {
    const connection = {
      getSignaturesForAddress: vi.fn().mockResolvedValue([
        { signature: "signature-1", slot: 10, blockTime: 1_700_000_000, err: null },
      ]),
      getParsedTransactions: vi.fn().mockResolvedValue([
        {
          slot: 10,
          blockTime: 1_700_000_000,
          version: MAX_SUPPORTED_TRANSACTION_VERSION,
          meta: { err: null, preBalances: [], postBalances: [] },
          transaction: { message: { accountKeys: [] } },
        },
      ]),
    } as unknown as Connection;

    const history = await fetchRecentTransactions(
      connection,
      fromPubkey.toBase58(),
      20,
    );

    expect(connection.getParsedTransactions).toHaveBeenCalledWith(
      ["signature-1"],
      { maxSupportedTransactionVersion: MAX_SUPPORTED_TRANSACTION_VERSION },
    );
    expect(history).toHaveLength(1);
    expect(history[0]).toMatchObject({
      signature: "signature-1",
      slot: 10,
      blockTime: 1_700_000_000,
      status: "success",
    });
  });

  it("drops transactions the RPC could not parse", async () => {
    const connection = {
      getSignaturesForAddress: vi.fn().mockResolvedValue([
        { signature: "signature-1", slot: 10, blockTime: null, err: null },
        { signature: "signature-2", slot: 11, blockTime: null, err: null },
      ]),
      getParsedTransactions: vi
        .fn()
        .mockResolvedValue([
          { slot: 10, meta: null, transaction: { message: { accountKeys: [] } } },
          null,
        ]),
    } as unknown as Connection;

    const history = await fetchRecentTransactions(
      connection,
      fromPubkey.toBase58(),
      20,
    );

    expect(history.map((item) => item.signature)).toEqual(["signature-1"]);
  });
});

describe("executeSolTransfer", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("signs and confirms the transaction", async () => {
    const connection = createConnectionMock();
    const sendTransaction = vi.fn().mockResolvedValue("signature");

    const signature = await executeSolTransfer(
      connection,
      fromPubkey,
      toPubkey,
      1_000_000,
      sendTransaction,
    );

    expect(signature).toBe("signature");
    expect(sendTransaction).toHaveBeenCalledTimes(1);
    expect(sendTransaction.mock.calls[0][0]).toBeInstanceOf(VersionedTransaction);
    expect(connection.getLatestBlockhash).toHaveBeenCalledTimes(1);
    expect(connection.getSignatureStatuses).toHaveBeenCalledExactlyOnceWith([
      "signature",
    ]);
  });

  it("notifies the caller right before asking for the signature", async () => {
    const connection = createConnectionMock();
    const sendTransaction = vi.fn().mockResolvedValue("signature");
    const onBeforeSign = vi.fn();

    await executeSolTransfer(
      connection,
      fromPubkey,
      toPubkey,
      1_000_000,
      sendTransaction,
      onBeforeSign,
    );

    expect(onBeforeSign).toHaveBeenCalledTimes(1);
    expect(sendTransaction).toHaveBeenCalledTimes(1);
    expect(onBeforeSign.mock.invocationCallOrder[0]).toBeLessThan(
      sendTransaction.mock.invocationCallOrder[0],
    );
  });

  it("fails when the simulation reports an error", async () => {
    const connection = createConnectionMock();
    (
      connection as unknown as { simulateTransaction: ReturnType<typeof vi.fn> }
    ).simulateTransaction.mockResolvedValue({
      value: { err: { InsufficientFundsForRent: { account_index: 1 } } },
    });
    const sendTransaction = vi.fn().mockResolvedValue("signature");

    await expect(
      executeSolTransfer(
        connection,
        fromPubkey,
        toPubkey,
        1_000_000,
        sendTransaction,
      ),
    ).rejects.toThrow("InsufficientFundsForRent");

    expect(sendTransaction).not.toHaveBeenCalled();
  });

  const transfer = (connection: Connection) =>
    executeSolTransfer(
      connection,
      fromPubkey,
      toPubkey,
      1_000_000,
      vi.fn().mockResolvedValue("signature"),
    );

  it("fails when the network rejects the confirmed transaction", async () => {
    const connection = createConnectionMock();
    vi.mocked(connection.getSignatureStatuses).mockResolvedValue({
      context: { slot: 1 },
      value: [
        {
          slot: 1,
          confirmations: 1,
          err: { InstructionError: [0, "Custom"] },
          confirmationStatus: "confirmed",
        },
      ],
    });

    await expect(transfer(connection)).rejects.toThrow(
      "A transação foi enviada, mas falhou na rede.",
    );
  });

  it("keeps waiting while the transaction is pending or the RPC fails", async () => {
    vi.useFakeTimers();
    const connection = createConnectionMock();
    vi.mocked(connection.getSignatureStatuses)
      .mockResolvedValueOnce({ context: { slot: 1 }, value: [null] })
      .mockRejectedValueOnce(new Error("429 Too Many Requests"));

    const result = transfer(connection);
    await vi.advanceTimersByTimeAsync(5_000);

    await expect(result).resolves.toBe("signature");
    expect(connection.getSignatureStatuses).toHaveBeenCalledTimes(3);
  });

  it("reports an expired transaction once it can no longer land", async () => {
    const connection = createConnectionMock();
    vi.mocked(connection.getBlockHeight).mockResolvedValue(500);
    vi.mocked(connection.getSignatureStatuses).mockResolvedValue({
      context: { slot: 1 },
      value: [null],
    });

    await expect(transfer(connection)).rejects.toThrow("block height exceeded");
  });

  it("asks the user to check the history when it cannot confirm", async () => {
    vi.useFakeTimers();
    const connection = createConnectionMock();
    vi.mocked(connection.getBlockHeight).mockRejectedValue(new Error("offline"));

    const result = transfer(connection).catch((error) => error);
    await vi.advanceTimersByTimeAsync(130_000);

    expect(getSolanaErrorUserMessage(await result)).toContain(
      "Confira seu histórico antes de enviar de novo",
    );
  });
});
