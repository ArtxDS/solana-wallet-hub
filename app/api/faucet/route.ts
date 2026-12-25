import { NextResponse } from "next/server";
import {
  INVALID_FAUCET_ADDRESS_MESSAGE,
  parseFaucetRequestBody,
} from "@/services/solana/faucet-request";
import {
  FaucetRequestError,
  requestFaucetSol,
} from "@/services/solana/faucet-service";
import { jsonError } from "@/utils/http-response";
import { getRequestIp } from "@/utils/request-ip";
import { createRequestLogger } from "@/utils/request-logging";

export async function POST(request: Request) {
  const logger = createRequestLogger("faucet.request");

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return logger.finish(jsonError(INVALID_FAUCET_ADDRESS_MESSAGE, 400), 400);
  }

  const recipient = parseFaucetRequestBody(body);
  if (!recipient) {
    return logger.finish(jsonError(INVALID_FAUCET_ADDRESS_MESSAGE, 400), 400);
  }

  try {
    const result = await requestFaucetSol(recipient, { ip: getRequestIp(request) });

    return logger.finish(
      NextResponse.json(
        { signature: result.signature, amount: result.amount },
        { headers: { "Cache-Control": "no-store" } },
      ),
      200,
    );
  } catch (error) {
    if (error instanceof FaucetRequestError) {
      return logger.finish(
        jsonError(error.message, error.status),
        error.status,
        { code: error.code },
      );
    }

    return logger.finish(
      jsonError("Não foi possível enviar SOL agora.", 500),
      500,
    );
  }
}
