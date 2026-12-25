import "server-only";
import { WalletAdapterNetwork } from "@solana/wallet-adapter-base";
import {
  getSolanaRpcUrlByName as getRpcUrl,
  resolveSolanaNetwork,
  type SolanaNetwork,
} from "@/lib/solana/config";
import { throwIfAborted, withAbortableTimeout } from "@/utils/timeout";
import { TOOL_TIMEOUT_MS } from "../config";
import type { AssistantContext } from "../schemas";
import type { AssistantToolRuntime } from "./types";

export const DEFAULT_TOOL_NETWORK: SolanaNetwork =
  WalletAdapterNetwork.Devnet;

export function resolveToolNetwork(context: AssistantContext): SolanaNetwork {
  return resolveSolanaNetwork(context.network ?? DEFAULT_TOOL_NETWORK);
}

export function getToolRpcUrl(context: AssistantContext): string {
  return getRpcUrl(resolveToolNetwork(context));
}

export async function withToolTimeout<T>(
  runtime: AssistantToolRuntime,
  operation: () => Promise<T>,
): Promise<T> {
  throwIfAborted(runtime.signal);
  const result = await withAbortableTimeout(
    operation(),
    TOOL_TIMEOUT_MS,
    runtime.signal,
  );
  throwIfAborted(runtime.signal);
  return result;
}
