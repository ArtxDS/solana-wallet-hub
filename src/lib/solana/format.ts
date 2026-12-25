export function shortenAddress(
  address: string,
  chars = 4,
  ellipsis = "...",
): string {
  if (!address || address.length < chars * 2) return address;
  return `${address.slice(0, chars)}${ellipsis}${address.slice(-chars)}`;
}

export function formatLamportsToSol(lamports: number, decimals = 4): string {
  const sol = lamports / 1_000_000_000;
  return sol.toLocaleString('pt-BR', {
    minimumFractionDigits: 0,
    maximumFractionDigits: decimals,
  });
}

export function formatSolAmount(sol: number, decimals = 4): string {
  return sol.toLocaleString('pt-BR', {
    minimumFractionDigits: 0,
    maximumFractionDigits: decimals,
  });
}

export function parseSolAmount(value: string): number | null {
  const normalizedValue = value
    .trim()
    .replace(/\s*SOL\s*$/i, "")
    .replace(/\s/g, "");

  // Rejects "1,234.56" and "1e5": guessing wrong here would send the wrong amount.
  if (!/^(\d*\.?\d+|\d+\.|\d{1,3}(\.\d{3})*,\d*|\d*,\d*)$/.test(normalizedValue)) {
    return null;
  }

  const normalized = normalizedValue.includes(",")
    ? normalizedValue.replace(/\./g, "").replace(",", ".")
    : normalizedValue;
  const amount = Number(normalized);

  return Number.isFinite(amount) ? amount : null;
}

export function formatTokenAmount(amount: number, decimals: number): string {
  return new Intl.NumberFormat("pt-BR", {
    maximumFractionDigits: decimals > 4 ? 6 : Math.max(decimals, 2),
  }).format(amount);
}

export function formatUsdValue(amount: number | null): string {
  if (amount === null) return "—";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: amount < 1 ? 4 : 2,
  }).format(amount);
}
