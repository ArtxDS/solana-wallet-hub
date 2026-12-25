import {
  listWalletAssets,
  WalletAssetsQueryError,
} from "@/services/solana/wallet-assets";
import { consumeSharedLimit, RATE_LIMIT_MESSAGE } from "@/services/rate-limit";
import { jsonError } from "@/utils/http-response";
import { NextResponse } from "next/server";

const WALLET_ASSETS_LIMIT = { name: "wallet-assets", limit: 60, windowSeconds: 60 };

export async function GET(request: Request) {
  if (!(await consumeSharedLimit(request, WALLET_ASSETS_LIMIT))) {
    return jsonError(RATE_LIMIT_MESSAGE, 429);
  }

  const url = new URL(request.url);

  try {
    const result = await listWalletAssets({
      address: url.searchParams.get("address"),
      network: url.searchParams.get("network"),
    });

    return NextResponse.json(result, {
      headers: { "Cache-Control": "private, max-age=15" },
    });
  } catch (error) {
    if (error instanceof WalletAssetsQueryError) {
      return jsonError(error.message, error.status);
    }
    throw error;
  }
}
