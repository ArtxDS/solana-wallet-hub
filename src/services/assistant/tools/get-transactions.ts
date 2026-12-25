import { PublicKey } from "@solana/web3.js";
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
    transactions: txs.map((tx) => {
      let type = "unknown";
      if (tx.details?.meta) {
        const preBalance = tx.details.meta.preBalances[0] ?? 0;
        const postBalance = tx.details.meta.postBalances[0] ?? 0;
        type = postBalance < preBalance ? "sent" : "received";
      }

      return {
        signature: tx.signature,
        slot: tx.slot,
        blockTime: tx.blockTime,
        status: tx.status,
        type,
      };
    }),
    count: txs.length,
  };
}
