import "server-only";
import { SOL_MINT_ADDRESS } from "@/lib/consts";
import {
  PRICE_PERIOD_DAYS,
  type PricePeriod,
  type PricePoint,
  type SolPrice,
} from "@/lib/sol-price";
import { createStaleCache } from "@/services/stale-cache";

const JUPITER_PRICE_URL = `https://lite-api.jup.ag/price/v3?ids=${SOL_MINT_ADDRESS}`;
const COINGECKO_URL = "https://api.coingecko.com/api/v3";
const PROVIDER_TIMEOUT_MS = 5_000;

export const SOL_PRICE_FRESH_SECONDS = 60;
export const SOL_PRICE_HISTORY_FRESH_SECONDS = 300;

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

async function fetchProvider<Payload>(url: string): Promise<Payload> {
  const response = await fetch(url, {
    headers: { accept: "application/json" },
    signal: AbortSignal.timeout(PROVIDER_TIMEOUT_MS),
    cache: "no-store",
  });
  if (!response.ok) {
    throw new Error(`Price provider responded ${response.status}.`);
  }
  return (await response.json()) as Payload;
}

function toSolPrice(priceUsd: unknown, change24h: unknown): SolPrice {
  if (!isFiniteNumber(priceUsd) || priceUsd <= 0) {
    throw new Error("Price provider returned no SOL price.");
  }
  return { priceUsd, change24h: isFiniteNumber(change24h) ? change24h : null };
}

async function fetchJupiterPrice(): Promise<SolPrice> {
  const payload = await fetchProvider<
    Record<string, { usdPrice?: unknown; priceChange24h?: unknown } | undefined>
  >(JUPITER_PRICE_URL);
  const entry = payload[SOL_MINT_ADDRESS];
  return toSolPrice(entry?.usdPrice, entry?.priceChange24h);
}

async function fetchCoinGeckoPrice(): Promise<SolPrice> {
  const { solana } = await fetchProvider<{
    solana?: { usd?: unknown; usd_24h_change?: unknown };
  }>(
    `${COINGECKO_URL}/simple/price?ids=solana&vs_currencies=usd&include_24hr_change=true`,
  );
  return toSolPrice(solana?.usd, solana?.usd_24h_change);
}

async function fetchCoinGeckoHistory(period: PricePeriod): Promise<PricePoint[]> {
  const { prices } = await fetchProvider<{ prices?: unknown }>(
    `${COINGECKO_URL}/coins/solana/market_chart?vs_currency=usd&days=${PRICE_PERIOD_DAYS[period]}`,
  );
  const points = (Array.isArray(prices) ? prices : [])
    .filter(
      (entry): entry is [number, number] =>
        Array.isArray(entry) &&
        isFiniteNumber(entry[0]) &&
        isFiniteNumber(entry[1]),
    )
    .map(([time, price]) => ({ time, price }));

  if (points.length === 0) {
    throw new Error("Price provider returned no history.");
  }
  return points;
}

const readPrice = createStaleCache<"sol", SolPrice>({
  freshMs: SOL_PRICE_FRESH_SECONDS * 1000,
  staleMs: 10 * 60_000,
  retryMs: 15_000,
  load: () => fetchJupiterPrice().catch(fetchCoinGeckoPrice),
});

const readHistory = createStaleCache({
  freshMs: SOL_PRICE_HISTORY_FRESH_SECONDS * 1000,
  staleMs: 6 * 60 * 60_000,
  retryMs: 60_000,
  load: fetchCoinGeckoHistory,
});

export function getSolPrice(): Promise<SolPrice> {
  return readPrice("sol");
}

export function getSolPriceHistory(period: PricePeriod): Promise<PricePoint[]> {
  return readHistory(period);
}
