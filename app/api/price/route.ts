import {
  getSolPrice,
  SOL_PRICE_FRESH_SECONDS,
} from "@/services/market/sol-price";
import { consumeLocalLimit, RATE_LIMIT_MESSAGE } from "@/services/rate-limit";
import { jsonError } from "@/utils/http-response";
import { NextResponse } from "next/server";

const PRICE_LIMIT = { name: "price", limit: 120, windowSeconds: 60 };

export async function GET(request: Request) {
  if (!consumeLocalLimit(request, PRICE_LIMIT)) {
    return jsonError(RATE_LIMIT_MESSAGE, 429);
  }

  try {
    return NextResponse.json(await getSolPrice(), {
      headers: {
        "Cache-Control": `public, max-age=30, s-maxage=${SOL_PRICE_FRESH_SECONDS}`,
      },
    });
  } catch {
    return jsonError("Preço do SOL indisponível no momento.", 503);
  }
}
