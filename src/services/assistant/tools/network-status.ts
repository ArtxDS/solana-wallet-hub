import { createServerConnection } from "@/services/solana/connection";
import { RPC_PING_TIMEOUT_MS } from "../config";
import type { AssistantContext } from "../schemas";
import { toolInputSchemas } from "./schemas";
import { getToolRpcUrl, resolveToolNetwork } from "./tool-runtime";
import { isAbortError, throwIfAborted, withAbortableTimeout } from "@/utils/timeout";
import type { AssistantToolRuntime } from "./types";

export async function networkStatusTool(
  _raw: unknown,
  context: AssistantContext,
  runtime: AssistantToolRuntime = {},
) {
  toolInputSchemas.get_network_status.parse(_raw);
  const network = resolveToolNetwork(context);

  throwIfAborted(runtime.signal);
  const start = Date.now();
  let latencyMs: number | null = null;
  let available = false;

  try {
    const connection = createServerConnection(getToolRpcUrl(context), "confirmed", runtime.signal);
    const result = await withAbortableTimeout(
      connection.getLatestBlockhash(),
      RPC_PING_TIMEOUT_MS,
      runtime.signal,
    );
    throwIfAborted(runtime.signal);
    if (result) {
      available = true;
      latencyMs = Date.now() - start;
    }
  } catch (error) {
    if (isAbortError(error)) throw error;
    available = false;
  }

  return { network, latencyMs, available };
}
