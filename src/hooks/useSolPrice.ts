"use client";

import { queryKeys } from "@/lib/query-keys";
import { PRICE_API_ENDPOINT, SOL_MINT_ADDRESS } from "@/lib/consts";
import { useQuery } from "@tanstack/react-query";
import axios from "axios";

type JupiterPriceResponse = {
  [mintAddress: string]: {
    usdPrice?: number;
    priceChange24h?: number;
  };
};

const PRICE_ENDPOINT = `${PRICE_API_ENDPOINT}?ids=${SOL_MINT_ADDRESS}`;

const PRICE_REFRESH_INTERVAL_MS = 60_000;

export function useSolPrice() {
  const query = useQuery({
    queryKey: queryKeys.solPrice,
    queryFn: async () => {
      const response = await axios.get<JupiterPriceResponse>(PRICE_ENDPOINT);
      const entry = response.data[SOL_MINT_ADDRESS];
      const nextPrice = entry?.usdPrice;

      if (typeof nextPrice !== "number" || !Number.isFinite(nextPrice)) {
        throw new Error("SOL price was not returned");
      }

      const nextChange = entry?.priceChange24h;

      return {
        priceUsd: nextPrice,
        change24h:
          typeof nextChange === "number" && Number.isFinite(nextChange)
            ? nextChange
            : null,
      };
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
