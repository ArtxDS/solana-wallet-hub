"use client";

import { useSolPrice } from "@/hooks/useSolPrice";

function formatPrice(priceUsd: number | null) {
  if (priceUsd === null) return "—";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(priceUsd);
}

function formatChange(change: number | null) {
  if (change === null) return null;
  const sign = change >= 0 ? "+" : "";
  return `${sign}${change.toFixed(2)}%`;
}

export function SOLPriceBadge() {
  const { priceUsd, change24h, isLoading } = useSolPrice();

  const formattedPrice = formatPrice(priceUsd);
  const formattedChange = formatChange(change24h);
  const isPositive = (change24h ?? 0) >= 0;

  return (
    <div
      data-tour="price"
      className="sol-price-badge flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-[11px] font-medium transition-colors min-[640px]:px-4 min-[640px]:text-[12px]"
      aria-label={`Preço do SOL: ${formattedPrice}, variação 24h: ${formattedChange ?? "indisponível"}`}
    >
      <span className="text-positive font-mono" aria-hidden="true">SOL</span>
      <span className="text-foreground tabular-nums">{isLoading ? "—" : formattedPrice}</span>
      {formattedChange && (
        <span
          className={`font-mono tabular-nums ${
            isPositive ? "text-positive" : "text-danger"
          }`}
        >
          {formattedChange}
        </span>
      )}
    </div>
  );
}