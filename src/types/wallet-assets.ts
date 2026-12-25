export type WalletAsset = {
  mint: string;
  name: string;
  symbol: string;
  image: string | null;
  amount: number;
  decimals: number;
  priceUsd: number | null;
  valueUsd: number | null;
};
