"use client";

import { queryKeys } from "@/lib/query-keys";
import type { WalletAsset } from "@/types/wallet-assets";
import { useQuery } from "@tanstack/react-query";

export type { WalletAsset };

type UseWalletAssetsOptions = {
  enabled?: boolean;
  refetchInterval?: number;
};

export function useWalletAssets(
  address: string,
  network: string,
  options: UseWalletAssetsOptions = {},
) {
  const { enabled = true, refetchInterval } = options;

  return useQuery({
    queryKey: queryKeys.walletAssets(network, address),
    queryFn: async (): Promise<WalletAsset[]> => {
      const params = new URLSearchParams({ address, network });
      const response = await fetch(`/api/wallet/assets?${params.toString()}`);
      if (!response.ok) throw new Error("Falha ao carregar tokens");
      const result = (await response.json()) as { assets?: WalletAsset[] };
      return result.assets ?? [];
    },
    enabled,
    staleTime: 15_000,
    refetchInterval,
  });
}
