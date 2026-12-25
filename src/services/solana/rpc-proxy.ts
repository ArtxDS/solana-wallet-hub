import "server-only";
import { z } from "zod";
import type { SolanaNetwork } from "@/lib/solana/config";
import { getSolanaRpcUrl } from "./rpc-url";

const MAX_BODY_LENGTH = 64 * 1024;
const MAX_BATCH_SIZE = 25;
const UPSTREAM_TIMEOUT_MS = 15_000;

// Only what the browser uses, so the route is not an open door to the provider.
const ALLOWED_METHODS = [
  "getAccountInfo",
  "getAsset",
  "getBalance",
  "getBlockHeight",
  "getFeeForMessage",
  "getLatestBlockhash",
  "getRecentPerformanceSamples",
  "getRecentPrioritizationFees",
  "getSignaturesForAddress",
  "getSignatureStatuses",
  "getTokenLargestAccounts",
  "getTransaction",
  "sendTransaction",
  "simulateTransaction",
] as const;

const RpcCallSchema = z.object({
  jsonrpc: z.literal("2.0"),
  id: z.union([z.string(), z.number()]),
  method: z.enum(ALLOWED_METHODS),
  params: z
    .union([z.array(z.unknown()), z.record(z.string(), z.unknown())])
    .optional(),
});

const RpcBodySchema = z.union([
  RpcCallSchema,
  z.array(RpcCallSchema).min(1).max(MAX_BATCH_SIZE),
]);

export type RpcBody = z.infer<typeof RpcBodySchema>;

export function parseRpcBody(text: string): RpcBody | null {
  if (text.length > MAX_BODY_LENGTH) return null;

  try {
    return RpcBodySchema.safeParse(JSON.parse(text)).data ?? null;
  } catch {
    return null;
  }
}

export function countRpcCalls(body: RpcBody): number {
  return Array.isArray(body) ? body.length : 1;
}

export function forwardRpc(
  network: SolanaNetwork,
  body: RpcBody,
): Promise<Response> {
  return fetch(getSolanaRpcUrl(network), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    cache: "no-store",
    signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
  });
}
