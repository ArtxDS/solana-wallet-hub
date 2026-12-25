import { fetchBalanceSol } from "@/lib/solana/transactions";
import { createServerConnection } from "./connection";

export async function getBalanceSol(
  rpcUrl: string,
  address: string,
  signal?: AbortSignal,
): Promise<number> {
  const connection = createServerConnection(rpcUrl, "confirmed", signal);
  return fetchBalanceSol(connection, address);
}
