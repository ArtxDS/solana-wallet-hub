import { fetchBalanceSol } from "@/lib/solana/transactions";
import { queryKeys } from "@/lib/query-keys";
import { isValidSolanaAddress } from "@/lib/solana/validation";
import { useSolanaNetwork } from "@/providers/SolanaProvider";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { LAMPORTS_PER_SOL, PublicKey } from "@solana/web3.js";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";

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
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: queryKeys.balance(addressString, network),
    queryFn: async () => {
      if (!addressString || !valid) throw new Error("Invalid address");
      return fetchBalanceSol(connection, addressString);
    },
    enabled: valid,
    staleTime: 30_000,
  });

  useEffect(() => {
    if (!addressString || !valid) return;
    const pubkey = new PublicKey(addressString);
    const subscriptionId = connection.onAccountChange(
      pubkey,
      (accountInfo) => {
        queryClient.setQueryData(
          queryKeys.balance(addressString, network),
          accountInfo.lamports / LAMPORTS_PER_SOL,
        );
      },
      { commitment: "confirmed" },
    );

    return () => {
      connection.removeAccountChangeListener(subscriptionId);
    };
  }, [connection, addressString, network, valid, queryClient]);

  return {
    balance: query.data ?? null,
    isLoading: query.isLoading,
    error: query.error ?? null,
    refetch: query.refetch,
  };
}
