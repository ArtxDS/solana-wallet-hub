import { NextResponse } from "next/server";
import { authorizeFaucetRequest } from "@/services/solana/faucet-auth";
import {
  INVALID_FAUCET_ADDRESS_MESSAGE,
  parseFaucetRequestBody,
} from "@/services/solana/faucet-request";
import {
  FaucetRequestError,
  requestFaucetSol,
} from "@/services/solana/faucet-service";
import { setWalletSessionCookie } from "@/services/solana/wallet-session";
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

  let sessionId: string | null = null;
  const finish = (
    response: Response,
    status: number,
    extra?: Record<string, unknown>,
  ) => {
    if (sessionId) setWalletSessionCookie(response, sessionId);
    return logger.finish(response, status, extra);
  };

  try {
    const authorization = await authorizeFaucetRequest(request, recipient, body);
    if (!authorization.authorized) {
      return finish(
        jsonError("Assine a mensagem na carteira para receber SOL de teste.", 401),
        401,
      );
    }
    sessionId = authorization.sessionId;

    const result = await requestFaucetSol(recipient, { ip: getRequestIp(request) });

    return finish(
      NextResponse.json(
        { signature: result.signature, amount: result.amount },
        { headers: { "Cache-Control": "no-store" } },
      ),
      200,
    );
  } catch (error) {
    if (error instanceof FaucetRequestError) {
      return finish(jsonError(error.message, error.status), error.status, {
        code: error.code,
      });
    }

    return finish(jsonError("Não foi possível enviar SOL agora.", 500), 500);
  }
}
