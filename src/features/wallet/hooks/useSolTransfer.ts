"use client";

import { useMascot } from "@/features/mascot";
import { useSolanaBalance } from "@/hooks/useSolanaBalance";
import { queryKeys } from "@/lib/query-keys";
import { executeSolTransfer } from "@/lib/solana/transactions";
import { useSolanaNetwork } from "@/providers/SolanaProvider";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { useQueryClient } from "@tanstack/react-query";
import { Connection, PublicKey, VersionedTransaction } from "@solana/web3.js";
import { useCallback } from "react";

export type SolTransferRequest = {
  to: string;
  amountSol: number;
  onBeforeSign?: () => void;
};

export type SolTransferResult = {
  signature: string;
  lamports: number;
  amountSol: number;
};

export function useSolTransfer() {
  const { connection } = useConnection();
  const { publicKey, sendTransaction } = useWallet();
  const { network } = useSolanaNetwork();
  const queryClient = useQueryClient();
  const { refetch: refetchBalance } = useSolanaBalance();
  const { emit } = useMascot();

  const invalidateWalletQueries = useCallback(async () => {
    const address = publicKey?.toBase58() ?? undefined;
    await refetchBalance();
    await queryClient.invalidateQueries({
      queryKey: queryKeys.balance(address, network),
    });
    await queryClient.invalidateQueries({
      queryKey: queryKeys.history(address, network),
    });
  }, [network, publicKey, queryClient, refetchBalance]);

  const sendTransfer = useCallback(
    async ({
      to,
      amountSol,
      onBeforeSign,
    }: SolTransferRequest): Promise<SolTransferResult> => {
      if (!publicKey) {
        throw new Error("Carteira não conectada.");
      }

      const lamports = Math.round(amountSol * 1_000_000_000);

      try {
        const signature = await executeSolTransfer(
          connection,
          publicKey,
          new PublicKey(to.trim()),
          lamports,
          sendTransaction as (
            transaction: VersionedTransaction,
            connection: Connection,
          ) => Promise<string>,
          onBeforeSign,
        );

        await invalidateWalletQueries();
        emit({ type: "transfer:confirmed" });

        return { signature, lamports, amountSol };
      } catch (error) {
        emit({ type: "transfer:failed" });
        throw error;
      }
    },
    [connection, emit, invalidateWalletQueries, publicKey, sendTransaction],
  );

  return { sendTransfer, invalidateWalletQueries };
}
