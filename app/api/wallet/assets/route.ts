import {
  listWalletAssets,
  WalletAssetsQueryError,
} from "@/services/solana/wallet-assets";
import { jsonError } from "@/utils/http-response";
import { NextResponse } from "next/server";

export async function GET(request: Request) {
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
