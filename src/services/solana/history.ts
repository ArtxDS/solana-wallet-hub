import {
  fetchRecentTransactions,
  type RecentTransaction,
} from "@/lib/solana/transactions";
import { createServerConnection } from "./connection";

export type HistoryItem = RecentTransaction;

export async function getRecentTransactions(
  rpcUrl: string,
  address: string,
  limit: number,
  signal?: AbortSignal,
): Promise<HistoryItem[]> {
  const connection = createServerConnection(rpcUrl, "confirmed", signal);
  return fetchRecentTransactions(connection, address, limit);
}
