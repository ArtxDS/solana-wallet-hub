export type SolPrice = {
  priceUsd: number;
  change24h: number | null;
};

export type PricePoint = { time: number; price: number };

export const PRICE_PERIOD_DAYS = {
  "1D": 1,
  "7D": 7,
  "30D": 30,
  "1A": 365,
} as const;

export type PricePeriod = keyof typeof PRICE_PERIOD_DAYS;

export function isPricePeriod(value: unknown): value is PricePeriod {
  return typeof value === "string" && Object.hasOwn(PRICE_PERIOD_DAYS, value);
}
