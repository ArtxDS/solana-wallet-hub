"use client";

import { queryKeys } from "@/lib/query-keys";
import type { PricePeriod, PricePoint } from "@/lib/sol-price";
import { useQuery } from "@tanstack/react-query";

export function useSolPriceHistory(period: PricePeriod) {
  const query = useQuery({
    queryKey: queryKeys.solPriceHistory(period),
    queryFn: async (): Promise<PricePoint[]> => {
      const response = await fetch(`/api/price/history?period=${period}`);
      if (!response.ok) throw new Error("Histórico indisponível");
      const result = (await response.json()) as { points?: PricePoint[] };
      return result.points ?? [];
    },
    retry: false,
  });

  return {
    points: query.data ?? [],
    isLoading: query.isLoading,
    error: query.isError ? "Histórico indisponível" : null,
    refetch: query.refetch,
  };
}
