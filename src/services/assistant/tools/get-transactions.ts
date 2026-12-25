import { PublicKey } from "@solana/web3.js";
import { describeWalletDelta, walletDeltaLamports } from "@/lib/solana/activity";
import { getRecentTransactions } from "@/services/solana/history";
import type { AssistantContext } from "../schemas";
import { toolInputSchemas } from "./schemas";
import { getToolRpcUrl, withToolTimeout } from "./tool-runtime";
import type { AssistantToolRuntime } from "./types";

export async function getTransactionsTool(
  raw: unknown,
  context: AssistantContext,
  runtime: AssistantToolRuntime = {},
) {
  const input = toolInputSchemas.get_recent_transactions.parse(raw);
  const address = input.address?.trim() || context.address;
  if (!address) throw new Error("No wallet address available.");
  new PublicKey(address);

  const limit = input.limit === undefined ? 10 : Math.min(20, Math.max(1, input.limit));
  const txs = await withToolTimeout(runtime, () =>
    getRecentTransactions(getToolRpcUrl(context), address, limit, runtime.signal),
  );

  return {
    transactions: txs.map((tx) => ({
      signature: tx.signature,
      slot: tx.slot,
      blockTime: tx.blockTime,
      status: tx.status,
      type: describeWalletDelta(walletDeltaLamports(tx.details, address)),
    })),
    count: txs.length,
  };
}
