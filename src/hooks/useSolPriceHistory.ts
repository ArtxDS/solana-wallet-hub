"use client";

import { queryKeys } from "@/lib/query-keys";
import { useQuery } from "@tanstack/react-query";
import axios from "axios";

export type PricePoint = { time: number; price: number };

const DAYS_BY_PERIOD: Record<string, number> = {
  "1D": 1,
  "7D": 7,
  "30D": 30,
  "1A": 365,
};

const COINGECKO_ENDPOINT =
  "https://api.coingecko.com/api/v3/coins/solana/market_chart";

export function useSolPriceHistory(period: string) {
  const days = DAYS_BY_PERIOD[period] ?? 1;

  const query = useQuery({
    queryKey: queryKeys.solPriceHistory(period),
    queryFn: async (): Promise<PricePoint[]> => {
      const response = await axios.get<{ prices: [number, number][] }>(
        COINGECKO_ENDPOINT,
        { params: { vs_currency: "usd", days } },
      );
      const raw = response.data?.prices ?? [];

      return raw
        .filter(
          (entry): entry is [number, number] =>
            Array.isArray(entry) &&
            typeof entry[0] === "number" &&
            typeof entry[1] === "number" &&
            Number.isFinite(entry[1]),
        )
        .map(([time, price]) => ({ time, price }));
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
