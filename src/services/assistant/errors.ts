import { isAbortError, isTimeoutError } from "@/utils/timeout";

export type AssistantStreamErrorCode =
  | "PROVIDER_UNAVAILABLE"
  | "PROVIDER_TIMEOUT"
  | "PROVIDER_REFUSAL"
  | "STREAM_INTERRUPTED"
  | "EMPTY_RESPONSE"
  | "RESPONSE_TOO_LONG"
  | "TOOL_ITERATION_LIMIT"
  | "SIDE_EFFECT_UNCERTAIN"
  | "INTERNAL_ERROR";

export class AssistantStreamError extends Error {
  constructor(
    public readonly code: AssistantStreamErrorCode,
    message: string,
    public readonly retryable: boolean,
    options?: { cause?: unknown },
  ) {
    super(message, options);
    this.name = "AssistantStreamError";
  }
}

const SAFE_TOOL_MESSAGE_PREFIXES = [
  "Wallet authorization required",
  "Faucet requests are limited to the authorized wallet",
  "Faucet not available on Mainnet",
  "Faucet indisponível",
  "Você já solicitou SOL recentemente",
  "Muitas solicitações",
  "Esta carteira já possui saldo suficiente",
  "Faucet sem fundos",
  "Não foi possível enviar SOL agora",
  "Saldo insuficiente",
  "RPC timeout",
  "Could not fetch balance",
  "Transaction not found",
  "No wallet address available",
];

export function safeToolErrorMessage(error: unknown): string {
  if (isAbortError(error)) {
    return "A operação foi cancelada.";
  }
  if (isTimeoutError(error)) {
    return "A operação demorou mais que o esperado. Tente novamente.";
  }

  const message = error instanceof Error ? error.message.trim() : "";
  if (
    message.length > 0 &&
    message.length <= 240 &&
    SAFE_TOOL_MESSAGE_PREFIXES.some((prefix) => message.startsWith(prefix))
  ) {
    return message;
  }

  return "Não foi possível executar esta operação agora. Tente novamente.";
}

function providerStatus(error: unknown): number | undefined {
  if (
    typeof error === "object" &&
    error !== null &&
    "status" in error &&
    typeof (error as { status?: unknown }).status === "number"
  ) {
    return (error as { status: number }).status;
  }
  return undefined;
}

export function toSafeStreamError(
  error: unknown,
  options: { sideEffectRisk?: boolean; timedOut?: boolean } = {},
): AssistantStreamError {
  if (options.sideEffectRisk) {
    return new AssistantStreamError(
      "SIDE_EFFECT_UNCERTAIN",
      "A solicitação pode ter sido concluída antes da falha. Verifique sua carteira antes de tentar novamente.",
      false,
      { cause: error },
    );
  }

  if (error instanceof AssistantStreamError) return error;

  if (options.timedOut || isTimeoutError(error)) {
    return new AssistantStreamError(
      "PROVIDER_TIMEOUT",
      "O assistente demorou demais para responder. Tente novamente.",
      true,
      { cause: error },
    );
  }

  const status = providerStatus(error);
  if (status === 429 || (status !== undefined && status >= 500)) {
    return new AssistantStreamError(
      "PROVIDER_UNAVAILABLE",
      "O assistente está indisponível agora. Tente novamente em instantes.",
      true,
      { cause: error },
    );
  }
  if (status !== undefined && status >= 400) {
    return new AssistantStreamError(
      "PROVIDER_UNAVAILABLE",
      "Não foi possível processar a solicitação do assistente.",
      false,
      { cause: error },
    );
  }

  return new AssistantStreamError(
    "INTERNAL_ERROR",
    "Não foi possível concluir a resposta do assistente. Tente novamente.",
    true,
    { cause: error },
  );
}
