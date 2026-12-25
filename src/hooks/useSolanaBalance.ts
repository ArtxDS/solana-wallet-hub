import { fetchBalanceSol } from "@/lib/solana/transactions";
import { queryKeys } from "@/lib/query-keys";
import { isValidSolanaAddress } from "@/lib/solana/validation";
import { useSolanaNetwork } from "@/providers/SolanaProvider";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import type { PublicKey } from "@solana/web3.js";
import { useQuery } from "@tanstack/react-query";

const BALANCE_REFRESH_INTERVAL_MS = 15_000;

function getAddressString(
  address: string | PublicKey | null | undefined,
): string | undefined {
  if (!address) return undefined;
  if (typeof address === "string") return address;
  return address.toBase58();
}

export function useSolanaBalance(address?: string | PublicKey) {
  const { connection } = useConnection();
  const { publicKey: walletPublicKey } = useWallet();
  const { network } = useSolanaNetwork();
  const resolved = address ?? walletPublicKey;
  const addressString = getAddressString(resolved);

  const valid = !!addressString && isValidSolanaAddress(addressString);

  const query = useQuery({
    queryKey: queryKeys.balance(addressString, network),
    queryFn: async () => {
      if (!addressString || !valid) throw new Error("Invalid address");
      return fetchBalanceSol(connection, addressString);
    },
    enabled: valid,
    staleTime: 30_000,
    refetchInterval: BALANCE_REFRESH_INTERVAL_MS,
  });

  return {
    balance: query.data ?? null,
    isLoading: query.isLoading,
    error: query.error ?? null,
    refetch: query.refetch,
  };
}
