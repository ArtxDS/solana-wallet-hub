"use client";

import { queryKeys } from "@/lib/query-keys";
import { averageFeeLamports } from "@/lib/solana/fees";
import { useSolanaNetwork } from "@/providers/SolanaProvider";
import { useConnection } from "@solana/wallet-adapter-react";
import { useQuery } from "@tanstack/react-query";
import { LAMPORTS_PER_SOL } from "@solana/web3.js";

export type SolNetworkMetrics = {
  tps: number | null;
  slotTimeMs: number | null;
  avgFeeSol: number | null;
  isLoading: boolean;
  error: string | null;
};

const METRICS_REFRESH_INTERVAL_MS = 15_000;

export function useSolNetworkMetrics(): SolNetworkMetrics {
  const { connection } = useConnection();
  const { network } = useSolanaNetwork();

  const query = useQuery({
    queryKey: queryKeys.solNetworkMetrics(network),
    queryFn: async () => {
      const [samples, fees] = await Promise.all([
        connection.getRecentPerformanceSamples(1),
        connection
          .getRecentPrioritizationFees({ lockedWritableAccounts: [] })
          .catch(() => []),
      ]);

      const sample = samples?.[0];
      let tps: number | null = null;
      let slotTimeMs: number | null = null;

      if (sample && sample.samplePeriodSecs > 0) {
        tps = sample.numTransactions / sample.samplePeriodSecs;
        if (sample.numSlots > 0) {
          slotTimeMs = (sample.samplePeriodSecs / sample.numSlots) * 1000;
        }
      }

      return {
        tps,
        slotTimeMs,
        avgFeeSol: averageFeeLamports(fees) / LAMPORTS_PER_SOL,
      };
    },
    refetchInterval: METRICS_REFRESH_INTERVAL_MS,
    retry: false,
  });

  const isError = query.isError;

  return {
    tps: isError ? null : (query.data?.tps ?? null),
    slotTimeMs: isError ? null : (query.data?.slotTimeMs ?? null),
    avgFeeSol: isError ? null : (query.data?.avgFeeSol ?? null),
    isLoading: query.isLoading,
    error: isError ? "Métricas indisponíveis" : null,
  };
}
