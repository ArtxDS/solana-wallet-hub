"use client";

import { queryKeys } from "@/lib/query-keys";
import { useSolanaNetwork } from "@/providers/SolanaProvider";
import { useConnection } from "@solana/wallet-adapter-react";
import { useQuery } from "@tanstack/react-query";

export type SolNetworkMetrics = {
  tps: number | null;
  slotTimeMs: number | null;
  avgFeeSol: number | null;
  isLoading: boolean;
  error: string | null;
};

const BASE_FEE_LAMPORTS = 5000;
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

      const prioritization =
        fees && fees.length > 0
          ? fees.reduce((sum, entry) => sum + (entry.prioritizationFee ?? 0), 0) /
            fees.length
          : 0;

      return {
        tps,
        slotTimeMs,
        avgFeeSol: (BASE_FEE_LAMPORTS + prioritization) / 1_000_000_000,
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
