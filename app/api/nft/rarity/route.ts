import { NextResponse } from "next/server";
import {
  getNftRarity,
  NftRarityQueryError,
} from "@/services/solana/nft-rarity";
import { consumeSharedLimit, RATE_LIMIT_MESSAGE } from "@/services/rate-limit";
import { jsonError } from "@/utils/http-response";

const NFT_RARITY_LIMIT = { name: "nft-rarity", limit: 30, windowSeconds: 60 };

export async function GET(request: Request) {
  if (!(await consumeSharedLimit(request, NFT_RARITY_LIMIT))) {
    return jsonError(RATE_LIMIT_MESSAGE, 429);
  }

  const url = new URL(request.url);

  try {
    const rarity = await getNftRarity({
      mint: url.searchParams.get("mint"),
      network: url.searchParams.get("network"),
    });

    return NextResponse.json(rarity ?? { rank: null, total: null }, {
      headers: {
        "Cache-Control":
          "public, max-age=300, s-maxage=3600, stale-while-revalidate=86400",
      },
    });
  } catch (error) {
    if (error instanceof NftRarityQueryError) {
      return jsonError(error.message, error.status);
    }
    throw error;
  }
}
