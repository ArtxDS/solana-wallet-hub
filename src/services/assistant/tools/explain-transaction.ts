import { LAMPORTS_PER_SOL } from "@solana/web3.js";
import { describeWalletDelta, walletDeltaLamports } from "@/lib/solana/activity";
import { MAX_SUPPORTED_TRANSACTION_VERSION } from "@/lib/solana/transactions";
import { createServerConnection } from "@/services/solana/connection";
import type { AssistantContext } from "../schemas";
import { toolInputSchemas } from "./schemas";
import { getToolRpcUrl, resolveToolNetwork, withToolTimeout } from "./tool-runtime";
import { throwIfAborted } from "@/utils/timeout";
import type { AssistantToolRuntime } from "./types";

export async function explainTransactionTool(
  raw: unknown,
  context: AssistantContext,
  runtime: AssistantToolRuntime = {},
) {
  const { signature } = toolInputSchemas.explain_transaction.parse(raw);
  const network = resolveToolNetwork(context);

  throwIfAborted(runtime.signal);
  const connection = createServerConnection(getToolRpcUrl(context), "confirmed", runtime.signal);
  const tx = await withToolTimeout(runtime, () =>
    connection.getParsedTransaction(signature, {
      maxSupportedTransactionVersion: MAX_SUPPORTED_TRANSACTION_VERSION,
    }),
  );

  if (!tx) throw new Error("Transaction not found or RPC timeout.");
  const meta = tx.meta;
  const accountKeys = tx.transaction.message.accountKeys;
  const feePayerDelta = meta ? (meta.postBalances[0] ?? 0) - (meta.preBalances[0] ?? 0) : 0;
  const walletDelta = context.address ? walletDeltaLamports(tx, context.address) : null;

  return {
    signature,
    status: meta?.err ? "failed" : "success",
    type: describeWalletDelta(walletDelta),
    amountSol: Math.abs(walletDelta ?? feePayerDelta) / LAMPORTS_PER_SOL,
    feeSol: (meta?.fee ?? 0) / LAMPORTS_PER_SOL,
    from: accountKeys[0]?.pubkey?.toString() ?? "unknown",
    to: accountKeys[1]?.pubkey?.toString() ?? "unknown",
    blockTime: tx.blockTime,
    slot: tx.slot,
    network,
  };
}
