import { fetchRecentTransactions } from "@/lib/solana/transactions";
import { queryKeys } from "@/lib/query-keys";
import { isValidSolanaAddress } from "@/lib/solana/validation";
import { useSolanaNetwork } from "@/providers/SolanaProvider";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import type { PublicKey } from "@solana/web3.js";
import { useQuery } from "@tanstack/react-query";

// The screens show at most 4, and each one costs a full transaction download.
const HISTORY_LIMIT = 5;

function getAddressString(
  address: string | PublicKey | null | undefined,
): string | undefined {
  if (!address) return undefined;
  if (typeof address === "string") return address;
  return address.toBase58();
}

export interface HistoryItem {
  signature: string;
  slot: number;
  blockTime: number | null;
  status: string;
  details: Awaited<
    ReturnType<typeof fetchRecentTransactions>
  >[number]["details"];
}

export function useTransactionHistory(address?: string | PublicKey) {
  const { connection } = useConnection();
  const { publicKey: walletPublicKey } = useWallet();
  const { network } = useSolanaNetwork();
  const resolved = address ?? walletPublicKey;
  const addressString = getAddressString(resolved);

  const valid = !!addressString && isValidSolanaAddress(addressString);

  const query = useQuery({
    queryKey: queryKeys.history(addressString, network),
    queryFn: async (): Promise<HistoryItem[]> => {
      if (!addressString || !valid) throw new Error("Invalid address");
      return fetchRecentTransactions(connection, addressString, HISTORY_LIMIT);
    },
    enabled: valid,
    staleTime: 60_000,
  });

  return {
    history: query.data ?? [],
    isLoading: query.isLoading,
    error: query.error ?? null,
    refetch: query.refetch,
  };
}
