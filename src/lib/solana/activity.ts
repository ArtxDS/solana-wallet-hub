type TransactionDetails = {
  transaction?: { message?: { accountKeys?: unknown[] } };
  meta?: { preBalances?: number[]; postBalances?: number[] } | null;
};

export function walletDeltaLamports(
  details: TransactionDetails,
  address: string,
): number | null {
  const accountKeys = details.transaction?.message?.accountKeys;
  const pre = details.meta?.preBalances;
  const post = details.meta?.postBalances;
  if (!Array.isArray(accountKeys) || !pre || !post) return null;

  let index = -1;
  accountKeys.forEach((key, i) => {
    const pubkey =
      typeof key === "string"
        ? key
        : (key as { pubkey?: { toBase58?: () => string } })?.pubkey
            ?.toBase58?.();
    if (pubkey === address) index = i;
  });

  if (index < 0 || index >= pre.length || index >= post.length) return null;
  return post[index] - pre[index];
}

export function describeWalletDelta(
  delta: number | null,
): "sent" | "received" | "unknown" {
  if (!delta) return "unknown";
  return delta > 0 ? "received" : "sent";
}

export function relativeTime(blockTime: number | null): string {
  if (!blockTime) return "—";
  const diffMs = Date.now() - blockTime * 1000;
  if (diffMs < 0) return new Date(blockTime * 1000).toLocaleString("pt-BR");
  const min = Math.floor(diffMs / 60000);
  if (min < 1) return "agora";
  if (min < 60) return `há ${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `há ${h} h`;
  return new Date(blockTime * 1000).toLocaleDateString("pt-BR");
}
