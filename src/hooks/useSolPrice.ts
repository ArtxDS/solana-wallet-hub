"use client";

import { queryKeys } from "@/lib/query-keys";
import type { SolPrice } from "@/lib/sol-price";
import { useQuery } from "@tanstack/react-query";

const PRICE_REFRESH_INTERVAL_MS = 60_000;

export function useSolPrice() {
  const query = useQuery({
    queryKey: queryKeys.solPrice,
    queryFn: async (): Promise<SolPrice> => {
      const response = await fetch("/api/price");
      if (!response.ok) throw new Error("Preço indisponível");
      return (await response.json()) as SolPrice;
    },
    refetchInterval: PRICE_REFRESH_INTERVAL_MS,
    retry: false,
  });

  return {
    priceUsd: query.data?.priceUsd ?? null,
    change24h: query.data?.change24h ?? null,
    isLoading: query.isLoading,
    refetch: query.refetch,
  };
}
