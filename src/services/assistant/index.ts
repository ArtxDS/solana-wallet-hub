import "server-only";
import { createAssistantClient, getAssistantModelCandidates } from "./anthropic/client";
import { widgetMessagesToAnthropic } from "./anthropic/messages";
import { checkAssistantRateLimit } from "./security/rate-limit";
import { assistantMessageText } from "./security/redaction";
import { containsSeedPhrase } from "./security/seed-phrase";
import { normalizeAssistantContext, WalletContextError } from "./security/wallet-context";
import { RequestSchema } from "./schemas";
import { createAssistantStreamResponse } from "./streaming/assistant-stream";
import { createSeedWarningResponse } from "./streaming/seed-warning";
import { jsonError } from "@/utils/http-response";
import { getRequestIp } from "@/utils/request-ip";
import { createRequestLogger } from "@/utils/request-logging";

const WALLET_SESSION_COOKIE = "swa_session";
const WALLET_SESSION_MAX_AGE_SECONDS = 60 * 60;

export async function handleAssistantRequest(request: Request): Promise<Response> {
  const logger = createRequestLogger("assistant.request");

  const providerConfigs = getAssistantModelCandidates();
  if (providerConfigs.length === 0) {
    return logger.finish(jsonError("Assistente não disponível.", 503), 503);
  }

  if (!(await checkAssistantRateLimit(request))) {
    return logger.finish(
      jsonError("Muitas solicitações. Tente novamente em instantes.", 429),
      429,
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return logger.finish(jsonError("Corpo da requisição inválido.", 400), 400);
  }

  const parsed = RequestSchema.safeParse(body);
  if (!parsed.success) {
    return logger.finish(
      jsonError(
        "Dados inválidos: " +
          (parsed.error.issues[0]?.message ?? "payload inválido"),
        400,
      ),
      400,
    );
  }

  const { messages, context: rawContext = {} } = parsed.data;
  const latestUserMessage = [...messages]
    .reverse()
    .find((message) => message.role === "user");
  if (
    latestUserMessage &&
    containsSeedPhrase(assistantMessageText(latestUserMessage))
  ) {
    return logger.finish(createSeedWarningResponse(), 200, {
      seedWarning: true,
    });
  }

  let normalizedContext: Awaited<ReturnType<typeof normalizeAssistantContext>>;
  try {
    normalizedContext = await normalizeAssistantContext(rawContext, request);
  } catch (error) {
    if (error instanceof WalletContextError) {
      return logger.finish(jsonError(error.message, error.status), error.status);
    }
    return logger.finish(jsonError("Contexto da carteira inválido.", 400), 400);
  }

  const { walletSessionId, ...context } = normalizedContext;

  const anthropicMessages = widgetMessagesToAnthropic(messages);
  if (anthropicMessages.length === 0) {
    return logger.finish(
      jsonError("Nenhuma mensagem válida encontrada.", 400),
      400,
    );
  }

  const response = createAssistantStreamResponse(
    createAssistantClient(providerConfigs[0]),
    anthropicMessages,
    context,
    {
      models: providerConfigs.map((config) => config.model),
      requestIp: getRequestIp(request),
      requestId: logger.requestId,
      startedAt: logger.startedAt,
      walletSessionId: walletSessionId ?? undefined,
    },
  );

  response.headers.set("X-Request-Id", logger.requestId);
  if (walletSessionId) {
    const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
    response.headers.set(
      "Set-Cookie",
      `${WALLET_SESSION_COOKIE}=${walletSessionId}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${WALLET_SESSION_MAX_AGE_SECONDS}${secure}`,
    );
  }

  return response;
}
