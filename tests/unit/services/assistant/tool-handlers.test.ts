import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { AssistantContext } from "@/services/assistant/schemas";
import { executeTool } from "@/services/assistant/tools/execute-tool";
import { Keypair } from "@solana/web3.js";

const mocks = vi.hoisted(() => ({
  balance: vi.fn(),
  transactions: vi.fn(),
  faucet: vi.fn(),
  parsedTransaction: vi.fn(),
  latestBlockhash: vi.fn(),
  feeForMessage: vi.fn(),
}));

vi.mock("@/services/solana/balance", () => ({ getBalanceSol: mocks.balance }));
vi.mock("@/services/solana/history", () => ({ getRecentTransactions: mocks.transactions }));
vi.mock("@/services/solana/faucet-service", () => ({
  requestFaucetSol: mocks.faucet,
  FaucetRequestError: class FaucetRequestError extends Error {},
}));
vi.mock("@solana/web3.js", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@solana/web3.js")>();
  return {
    ...actual,
    Connection: class {
      getParsedTransaction = mocks.parsedTransaction;
      getLatestBlockhash = mocks.latestBlockhash;
      getFeeForMessage = mocks.feeForMessage;
    },
  };
});

describe("individual assistant tool handlers", () => {
  const originalEnv = process.env;
  const address = "11111111111111111111111111111111";

  beforeEach(() => {
    vi.useFakeTimers();
    process.env = { ...originalEnv };
    mocks.balance.mockResolvedValue(1.5);
    mocks.transactions.mockResolvedValue([{ signature: "sig-1", slot: 7, blockTime: 10, status: "confirmed", details: { transaction: { message: { accountKeys: ["sender", address] } }, meta: { preBalances: [10, 0], postBalances: [5, 5] } } }]);
    mocks.faucet.mockResolvedValue({ signature: "faucet-sig", amount: 0.08 });
    mocks.parsedTransaction.mockResolvedValue({
      meta: { err: null, postBalances: [2_000_000_000], preBalances: [1_000_000_000], fee: 5000 },
      transaction: { message: { accountKeys: [{ pubkey: { toString: () => "from-key" } }, { pubkey: { toString: () => "to-key" } }] } },
      blockTime: 11,
      slot: 8,
    });
    mocks.latestBlockhash.mockResolvedValue({ blockhash: "hash" });
    mocks.feeForMessage.mockResolvedValue({ value: 5000 });
  });

  afterEach(() => {
    vi.useRealTimers();
    process.env = originalEnv;
    vi.clearAllMocks();
  });

  it("gets a wallet balance", async () => {
    await expect(executeTool("get_balance", {}, { address, network: "devnet" })).resolves.toEqual({ address, balanceSol: 1.5, network: "devnet" });
  });

  it("allows public balance queries for an explicit address", async () => {
    const otherAddress = Keypair.generate().publicKey.toBase58();
    await expect(
      executeTool("get_balance", { address: otherAddress }, { address, network: "devnet" }),
    ).resolves.toEqual({ address: otherAddress, balanceSol: 1.5, network: "devnet" });
  });

  it("uses the connected address when no explicit address is provided", async () => {
    await expect(
      executeTool("get_balance", {}, { address, network: "devnet" }),
    ).resolves.toEqual({ address, balanceSol: 1.5, network: "devnet" });
  });

  it("maps recent transaction history", async () => {
    await expect(executeTool("get_recent_transactions", { address, limit: 2 }, { network: "devnet" })).resolves.toEqual({
      transactions: [{ signature: "sig-1", slot: 7, blockTime: 10, status: "confirmed", type: "received" }],
      count: 1,
    });
  });

  it("explains a parsed transaction", async () => {
    const result = await executeTool("explain_transaction", { signature: "valid-signature" }, { network: "devnet" }) as Record<string, unknown>;
    expect(result).toMatchObject({ signature: "valid-signature", status: "success", type: "unknown", amountSol: 1, feeSol: 0.000005, from: "from-key", to: "to-key", slot: 8 });
  });

  it("describes transactions from the wallet's point of view", async () => {
    const receiver = Keypair.generate().publicKey;
    const sender = Keypair.generate().publicKey;
    const transaction = { message: { accountKeys: [{ pubkey: sender }, { pubkey: receiver }] } };
    const meta = { err: null, preBalances: [3_000_000_000, 0], postBalances: [1_000_000_000, 2_000_000_000], fee: 5000 };
    mocks.parsedTransaction.mockResolvedValue({ meta, transaction, blockTime: 11, slot: 8 });
    mocks.transactions.mockResolvedValue([
      { signature: "sig-1", slot: 8, blockTime: 11, status: "success", details: { meta, transaction } },
    ]);

    for (const [wallet, type] of [[receiver, "received"], [sender, "sent"]] as const) {
      const context: AssistantContext = { address: wallet.toBase58(), network: "devnet" };
      await expect(
        executeTool("explain_transaction", { signature: "valid-signature" }, context),
      ).resolves.toMatchObject({ type, amountSol: 2 });
      await expect(
        executeTool("get_recent_transactions", {}, context),
      ).resolves.toMatchObject({ transactions: [{ type }] });
    }
  });

  it("reports network availability and latency", async () => {
    const result = await executeTool("get_network_status", {}, { network: "devnet" }) as { network: string; available: boolean; latencyMs: number | null };
    expect(result).toMatchObject({ network: "devnet", available: true });
    expect(result.latencyMs).toEqual(expect.any(Number));
  });

  it("returns a faucet proposal without dispatching for the authorized wallet", async () => {
    await expect(
      executeTool(
        "request_devnet_faucet",
        {},
        { network: "devnet", authenticatedAddress: address },
        { requestIp: "203.0.113.11" },
      ),
    ).resolves.toMatchObject({ proposal: true, address, amountSol: 0.08, network: "devnet" });
    expect(mocks.faucet).not.toHaveBeenCalled();
  });

  it("rejects faucet requests without wallet authorization", async () => {
    await expect(
      executeTool("request_devnet_faucet", { address }, { address, network: "devnet" }),
    ).rejects.toThrow("Wallet authorization required");
    expect(mocks.faucet).not.toHaveBeenCalled();
  });

  it("rejects faucet requests for a different address", async () => {
    const otherAddress = Keypair.generate().publicKey.toBase58();
    await expect(
      executeTool(
        "request_devnet_faucet",
        { address: otherAddress },
        { network: "devnet", authenticatedAddress: address },
      ),
    ).rejects.toThrow("limited to the authorized wallet");
    expect(mocks.faucet).not.toHaveBeenCalled();
  });

  it("prepares a transfer proposal without signing or sending", async () => {
    const context: AssistantContext = { address, network: "devnet", authenticatedAddress: address };
    await expect(executeTool("prepare_transfer", { to: address, amountSol: 0.5 }, context)).resolves.toEqual({
      proposal: true,
      from: address,
      to: address,
      displayTo: "1111...1111",
      amountSol: 0.5,
      estimatedFeeSol: 0.000005,
      network: "devnet",
      currentBalanceSol: 1.5,
    });
    expect(mocks.faucet).not.toHaveBeenCalled();
  });

  it("falls back to 0.008 SOL when the RPC fee estimate is unavailable", async () => {
    mocks.feeForMessage.mockResolvedValue({ value: null });
    const context: AssistantContext = { address, network: "devnet", authenticatedAddress: address };
    await expect(
      executeTool("prepare_transfer", { to: address, amountSol: 0.5 }, context),
    ).resolves.toMatchObject({ estimatedFeeSol: 0.008 });
  });

  it("falls back to 0.008 SOL when the RPC fee estimate fails", async () => {
    mocks.feeForMessage.mockRejectedValue(new Error("rpc unavailable"));
    const context: AssistantContext = { address, network: "devnet", authenticatedAddress: address };
    await expect(
      executeTool("prepare_transfer", { to: address, amountSol: 0.5 }, context),
    ).resolves.toMatchObject({ estimatedFeeSol: 0.008 });
  });

  it("rejects transfer proposals without wallet authorization", async () => {
    await expect(
      executeTool("prepare_transfer", { to: address, amountSol: 0.5 }, { address, network: "devnet" }),
    ).rejects.toThrow("Wallet authorization required");
  });
});
