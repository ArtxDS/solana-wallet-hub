import type {
  AssistantError,
  AssistantEvent,
  AssistantRequest,
  AssistantSendOptions,
  AssistantTransport,
} from "@artxds/widget-kit/assistant/transport";
import { HttpTransport } from "@artxds/widget-kit/assistant/transport";
import { limitAssistantHistory, MAX_CLIENT_HISTORY_MESSAGES } from "@/lib/assistant/history";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function serverErrorMessage(details: unknown): string | undefined {
  if (!isRecord(details)) return undefined;
  const body = typeof details.body === "string" ? details.body : undefined;
  if (!body) return undefined;
  try {
    const parsed = JSON.parse(body);
    if (isRecord(parsed) && typeof parsed.error === "string" && parsed.error.trim().length > 0) {
      return parsed.error.trim();
    }
  } catch {
    return undefined;
  }
  return undefined;
}

function detailsStatus(details: unknown): number | undefined {
  if (!isRecord(details)) return undefined;
  const status = (details as { status?: unknown }).status;
  return typeof status === "number" ? status : undefined;
}

export function toClientAssistantError(error: unknown): AssistantError {
  const details = isRecord(error)
    ? (error as { details?: unknown }).details
    : undefined;
  const status = detailsStatus(details);
  const serverMessage = serverErrorMessage(details);

  const safe = (
    message: string,
    code: AssistantError["code"],
    retryable: boolean,
  ): AssistantError => ({
    code,
    message,
    retryable,
    details: status !== undefined ? { status } : undefined,
  });

  const code = typeof error === "object" && error !== null ? (error as { code?: unknown }).code : undefined;

  if (code === "aborted") {
    return safe("Solicitação cancelada.", "aborted", false);
  }
  if (code === "timeout") {
    return safe("O assistente demorou demais para responder. Tente novamente.", "timeout", true);
  }
  if (code === "invalid-response" || code === "invalid-event") {
    return safe("A resposta do assistente foi interrompida. Tente novamente.", "invalid-response", true);
  }
  if (code === "invalid-request") {
    return safe("Não foi possível processar a solicitação do assistente.", "invalid-request", false);
  }
  if (code === "action") {
    return safe("Não foi possível executar esta operação.", "action", false);
  }
  if (code === "transport") {
    if (serverMessage) {
      const retryable = status === 429 || (status !== undefined && status >= 500) || status === undefined;
      return safe(serverMessage, "transport", retryable);
    }
    if (status === 429) {
      return safe("Muitas solicitações. Tente novamente mais tarde.", "transport", true);
    }
    if (status !== undefined && status >= 500) {
      return safe("O assistente está indisponível agora. Tente novamente em instantes.", "transport", true);
    }
    if (status !== undefined && status >= 400) {
      return safe("Não foi possível processar a solicitação do assistente.", "transport", false);
    }
    return safe("Não foi possível conectar ao assistente.", "transport", true);
  }

  return safe(serverMessage ?? "Não foi possível concluir a resposta do assistente. Tente novamente.", "transport", true);
}

export class ReliableAssistantTransport implements AssistantTransport {
  constructor(
    private readonly inner: AssistantTransport,
    private readonly maxHistory: number = MAX_CLIENT_HISTORY_MESSAGES,
  ) {}

  async *send(
    request: AssistantRequest,
    options?: AssistantSendOptions,
  ): AsyncIterableIterator<AssistantEvent> {
    const messages = limitAssistantHistory(request.messages, this.maxHistory);
    try {
      for await (const event of this.inner.send({ ...request, messages }, options)) {
        yield event;
      }
    } catch (error) {
      throw toClientAssistantError(error);
    }
  }
}

let _transport: AssistantTransport | null = null;

export function getTransport(): AssistantTransport {
  if (!_transport) {
    _transport = new ReliableAssistantTransport(
      new HttpTransport({
        endpoint: "/api/assistant",
        accept: "application/x-ndjson",
        timeoutMs: 60000,
      }),
      MAX_CLIENT_HISTORY_MESSAGES,
    );
  }
  return _transport;
}
