import { isPricePeriod } from "@/lib/sol-price";
import {
  getSolPriceHistory,
  SOL_PRICE_HISTORY_FRESH_SECONDS,
} from "@/services/market/sol-price";
import { consumeLocalLimit, RATE_LIMIT_MESSAGE } from "@/services/rate-limit";
import { jsonError } from "@/utils/http-response";
import { NextResponse } from "next/server";

const HISTORY_LIMIT = { name: "price-history", limit: 60, windowSeconds: 60 };

export async function GET(request: Request) {
  if (!consumeLocalLimit(request, HISTORY_LIMIT)) {
    return jsonError(RATE_LIMIT_MESSAGE, 429);
  }

  const period = new URL(request.url).searchParams.get("period");
  if (!isPricePeriod(period)) return jsonError("Período inválido.", 400);

  try {
    const points = await getSolPriceHistory(period);
    return NextResponse.json(
      { points },
      {
        headers: {
          "Cache-Control": `public, max-age=${SOL_PRICE_HISTORY_FRESH_SECONDS}`,
        },
      },
    );
  } catch {
    return jsonError("Histórico de preço indisponível no momento.", 503);
  }
}
