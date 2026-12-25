// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { Connection, PublicKey, Transaction } from "@solana/web3.js";
import {
  executeSolTransfer,
  fetchRecentTransactions,
  MAX_SUPPORTED_TRANSACTION_VERSION,
} from "@/lib/solana/transactions";

const fromPubkey = new PublicKey("11111111111111111111111111111111");
const toPubkey = new PublicKey("So11111111111111111111111111111111111111112");

function createConnectionMock() {
  return {
    getLatestBlockhash: vi.fn().mockResolvedValue({
      blockhash: new Uint8Array(32),
    }),
    getFeeForMessage: vi.fn().mockResolvedValue({ value: 5000 }),
    simulateTransaction: vi.fn().mockResolvedValue({ value: { err: null } }),
    confirmTransaction: vi.fn().mockResolvedValue({ context: { slot: 1 } }),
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
    expect(sendTransaction.mock.calls[0][0]).toBeInstanceOf(Transaction);
    expect(connection.confirmTransaction).toHaveBeenCalledTimes(1);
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
    ).simulateTransaction.mockResolvedValue({ value: { err: new Error("boom") } });
    const sendTransaction = vi.fn().mockResolvedValue("signature");

    await expect(
      executeSolTransfer(
        connection,
        fromPubkey,
        toPubkey,
        1_000_000,
        sendTransaction,
      ),
    ).rejects.toThrow("A simulação da transação falhou.");

    expect(sendTransaction).not.toHaveBeenCalled();
  });
});
