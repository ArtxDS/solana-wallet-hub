export const queryKeys = {
  balance: (address?: string, network?: string) =>
    ["balance", network ?? null, address ?? null] as const,
  history: (address?: string, network?: string) =>
    ["history", network ?? null, address ?? null] as const,
  walletAssets: (network: string, address: string) =>
    ["wallet-assets", network, address] as const,
  solPrice: ["sol-price"] as const,
  solPriceHistory: (period: string) => ["sol-price-history", period] as const,
  solNetworkMetrics: (network: string) => ["sol-network-metrics", network] as const,
};
