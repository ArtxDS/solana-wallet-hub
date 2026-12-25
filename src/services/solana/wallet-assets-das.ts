import "server-only";
import type { PublicKey } from "@solana/web3.js";
import type { WalletAsset } from "@/types/wallet-assets";

const DAS_TIMEOUT_MS = 7_000;

type DasAsset = {
  id?: string;
  interface?: string;
  content?: {
    metadata?: { name?: string; symbol?: string };
    links?: { image?: string };
  };
  token_info?: {
    balance?: number;
    decimals?: number;
    symbol?: string;
    price_info?: { price_per_token?: number; total_price?: number };
  };
};

function fromDasAsset(asset: DasAsset): WalletAsset | null {
  const info = asset.token_info;
  if (
    !info ||
    !asset.id ||
    !Number.isFinite(info.balance) ||
    !Number.isFinite(info.decimals)
  ) {
    return null;
  }

  const amount = info.balance! / 10 ** info.decimals!;
  if (amount <= 0) return null;

  return {
    mint: asset.id,
    name:
      asset.content?.metadata?.name?.trim() || info.symbol || "Token Solana",
    symbol:
      info.symbol?.trim() || asset.content?.metadata?.symbol?.trim() || "",
    image: asset.content?.links?.image || null,
    amount,
    decimals: info.decimals!,
    priceUsd: Number.isFinite(info.price_info?.price_per_token)
      ? info.price_info!.price_per_token!
      : null,
    valueUsd: Number.isFinite(info.price_info?.total_price)
      ? info.price_info!.total_price!
      : null,
  };
}

export async function fetchDasAssets(
  rpcUrl: string,
  owner: PublicKey,
): Promise<WalletAsset[] | null> {
  try {
    const response = await fetch(rpcUrl, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: "wallet-assets",
        method: "getAssetsByOwner",
        params: {
          ownerAddress: owner.toBase58(),
          page: 1,
          limit: 1000,
          displayOptions: { showFungible: true },
        },
      }),
      signal: AbortSignal.timeout(DAS_TIMEOUT_MS),
      cache: "no-store",
    });

    const payload = (await response.json()) as {
      result?: { items?: DasAsset[] };
      error?: unknown;
    };

    if (!response.ok || payload.error || !Array.isArray(payload.result?.items)) {
      return null;
    }

    return payload.result.items
      .filter(
        (asset) =>
          asset.interface === "FungibleToken" ||
          asset.interface === "FungibleAsset",
      )
      .map(fromDasAsset)
      .filter((asset): asset is WalletAsset => asset !== null)
      .sort((a, b) => (b.valueUsd ?? 0) - (a.valueUsd ?? 0));
  } catch {
    return null;
  }
}
