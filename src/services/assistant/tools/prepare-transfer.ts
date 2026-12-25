import { LAMPORTS_PER_SOL, PublicKey, SystemProgram, TransactionMessage } from "@solana/web3.js";
import { getBalanceSol } from "@/services/solana/balance";
import { createServerConnection } from "@/services/solana/connection";
import type { AssistantContext } from "../schemas";
import { toolInputSchemas } from "./schemas";
import { getToolRpcUrl, resolveToolNetwork, withToolTimeout } from "./tool-runtime";
import { isAbortError, throwIfAborted } from "@/utils/timeout";
import type { AssistantToolRuntime } from "./types";

const FALLBACK_ESTIMATED_FEE_SOL = 0.008;

async function estimateTransferFeeSol(
  rpcUrl: string,
  fromPubkey: PublicKey,
  toPubkey: PublicKey,
  lamports: number,
  runtime: AssistantToolRuntime,
): Promise<number> {
  try {
    const connection = createServerConnection(rpcUrl, "confirmed", runtime.signal);
    const latestBlockhash = await withToolTimeout(runtime, () =>
      connection.getLatestBlockhash(),
    );

    const message = new TransactionMessage({
      payerKey: fromPubkey,
      recentBlockhash: latestBlockhash.blockhash,
      instructions: [
        SystemProgram.transfer({ fromPubkey, toPubkey, lamports }),
      ],
    }).compileToV0Message();

    const fee = await withToolTimeout(runtime, () =>
      connection.getFeeForMessage(message),
    );

    if (!fee.value) return FALLBACK_ESTIMATED_FEE_SOL;
    return fee.value / LAMPORTS_PER_SOL;
  } catch (error) {
    if (isAbortError(error)) throw error;
    return FALLBACK_ESTIMATED_FEE_SOL;
  }
}

export async function prepareTransferTool(
  raw: unknown,
  context: AssistantContext,
  runtime: AssistantToolRuntime = {},
) {
  const { to, amountSol } = toolInputSchemas.prepare_transfer.parse(raw);
  const toPubkey = new PublicKey(to);

  const from = context.authenticatedAddress;
  if (!from) {
    throw new Error("Wallet authorization required. Sign the authorization message in the panel.");
  }
  const fromPubkey = new PublicKey(from);

  throwIfAborted(runtime.signal);
  const network = resolveToolNetwork(context);
  const rpcUrl = getToolRpcUrl(context);
  const [balance, estimatedFeeSol] = await Promise.all([
    withToolTimeout(runtime, () => getBalanceSol(rpcUrl, from, runtime.signal)),
    estimateTransferFeeSol(
      rpcUrl,
      fromPubkey,
      toPubkey,
      Math.round(amountSol * LAMPORTS_PER_SOL),
      runtime,
    ),
  ]);

  const totalNeeded = amountSol + estimatedFeeSol;
  if (balance < totalNeeded) {
    throw new Error(`Saldo insuficiente. Você tem ${balance.toFixed(6)} SOL mas precisa de ${totalNeeded.toFixed(6)} SOL (incluindo taxa estimada).`);
  }

  const displayTo = `${to.slice(0, 4)}...${to.slice(-4)}`;
  return {
    proposal: true,
    from,
    to,
    displayTo,
    amountSol,
    estimatedFeeSol,
    network,
    currentBalanceSol: balance,
  };
}
