import "server-only";
import type { PublicKey } from "@solana/web3.js";
import { createRedisClient } from "@/services/redis";
import {
  OperationAbortedError,
  OperationTimeoutError,
} from "@/utils/timeout";
import { dispatchFaucetSol, FaucetError } from "./faucet";
import { getFaucetConfig } from "./faucet-config";
import { FaucetRequestError } from "./faucet-errors";
import {
  checkFaucetIpRateLimit,
  reserveFaucetCooldown,
  type FaucetCooldownReservation,
} from "./faucet-policy";

export { FaucetRequestError };
export {
  FAUCET_COOLDOWN_SECONDS,
  FAUCET_IP_RATE_LIMIT,
  FAUCET_IP_RATE_LIMIT_WINDOW,
} from "./faucet-policy";

function unavailableError(): FaucetRequestError {
  return new FaucetRequestError(
    "Faucet indisponível no momento.",
    "UNAVAILABLE",
    500,
  );
}

export async function requestFaucetSol(
  recipient: PublicKey,
  options: { ip: string; signal?: AbortSignal },
): Promise<{ signature: string; amount: number }> {
  const { signal } = options;

  let config: ReturnType<typeof getFaucetConfig>;
  try {
    config = getFaucetConfig();
  } catch {
    throw unavailableError();
  }

  if (signal?.aborted) throw new OperationAbortedError();

  const redis = createRedisClient();
  if (!redis) throw unavailableError();

  let reservation: FaucetCooldownReservation | null = null;

  try {
    reservation = await reserveFaucetCooldown(redis, recipient);
    if (!reservation) {
      throw new FaucetRequestError(
        "Você já solicitou SOL recentemente. Tente novamente em 8 horas.",
        "COOLDOWN",
        429,
      );
    }

    const ipAllowed = await checkFaucetIpRateLimit(redis, options.ip);
    if (!ipAllowed) {
      throw new FaucetRequestError(
        "Muitas solicitações. Tente novamente mais tarde.",
        "IP_RATE_LIMIT",
        429,
      );
    }

    const result = await dispatchFaucetSol(
      recipient,
      {
        rpcUrl: config.rpcUrl,
        secretKey: config.secretKey,
        amountSol: config.amountSol,
      },
      signal,
    );

    reservation.commit();
    return result;
  } catch (error) {
    if (error instanceof FaucetError && error.code === "CONFIRMATION_UNKNOWN") {
      reservation?.commit();
      throw new FaucetRequestError(
        "Não foi possível confirmar o envio. Confira seu saldo em alguns minutos.",
        "CONFIRMATION_UNKNOWN",
        504,
      );
    }

    await reservation?.release();

    if (error instanceof OperationAbortedError) throw error;
    if (error instanceof OperationTimeoutError) throw error;
    if (error instanceof FaucetRequestError) throw error;

    if (error instanceof FaucetError) {
      if (error.code === "BALANCE_TOO_HIGH") {
        throw new FaucetRequestError(
          "Esta carteira já possui saldo suficiente para o faucet.",
          "BALANCE_TOO_HIGH",
          400,
        );
      }
      if (error.code === "FAUCET_LOW_FUNDS") {
        throw new FaucetRequestError(
          "Faucet sem fundos no momento.",
          "FAUCET_LOW_FUNDS",
          503,
        );
      }
    }

    throw new FaucetRequestError(
      "Não foi possível enviar SOL agora.",
      "SEND_FAILED",
      500,
    );
  }
}
