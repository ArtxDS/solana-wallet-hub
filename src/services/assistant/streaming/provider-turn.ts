import type Anthropic from "@anthropic-ai/sdk";
import { buildSystemPrompt } from "../anthropic/system-prompt";
import { ASSISTANT_TOOLS } from "../tools/definitions";
import type { AssistantContext } from "../schemas";
import {
  AssistantStreamError,
} from "../errors";
import { PROVIDER_TURN_TIMEOUT_MS } from "../config";
import {
  isTimeoutError,
  withAbortableTimeout,
} from "@/utils/timeout";
import { streamAnthropicTurn, type AnthropicTurn } from "./anthropic-stream";

export type ProviderTurnResult =
  | { status: "cancelled" }
  | {
      status: "completed";
      turn: AnthropicTurn;
      activeModelIndex: number;
    };

type RunProviderTurnOptions = {
  client: Anthropic;
  models: string[];
  startIndex: number;
  messages: Anthropic.MessageParam[];
  context: AssistantContext;
  signal: AbortSignal;
  enqueue: (event: Record<string, unknown>) => boolean;
  hasSentContent: () => boolean;
  isCancelled: () => boolean;
  requestId?: string;
};

export async function runProviderTurn({
  client,
  models,
  startIndex,
  messages,
  context,
  signal,
  enqueue,
  hasSentContent,
  isCancelled,
  requestId,
}: RunProviderTurnOptions): Promise<ProviderTurnResult> {
  let activeModelIndex = startIndex;

  for (let attempt = activeModelIndex; attempt < models.length; attempt += 1) {
    const model = models[attempt];
    const turnController = new AbortController();
    const onOuterAbort = () => turnController.abort();
    let turnTimer: ReturnType<typeof setTimeout> | undefined;
    let providerTimedOut = false;
    const attemptStartedAt = Date.now();

    signal.addEventListener("abort", onOuterAbort, { once: true });

    try {
      if (PROVIDER_TURN_TIMEOUT_MS > 0) {
        turnTimer = setTimeout(() => {
          providerTimedOut = true;
          turnController.abort();
        }, PROVIDER_TURN_TIMEOUT_MS);
      }

      const turn = await withAbortableTimeout(
        streamAnthropicTurn(
          client,
          {
            model,
            system: buildSystemPrompt(context),
            tools: ASSISTANT_TOOLS,
            messages,
            signal: turnController.signal,
          },
          enqueue,
        ),
        PROVIDER_TURN_TIMEOUT_MS,
        turnController.signal,
      );

      return { status: "completed", turn, activeModelIndex: attempt };
    } catch (error) {
      if (signal.aborted || isCancelled()) return { status: "cancelled" };

      if (providerTimedOut || isTimeoutError(error)) {
        throw new AssistantStreamError(
          "PROVIDER_TIMEOUT",
          "O assistente demorou demais para responder. Tente novamente.",
          true,
        );
      }

      const status = (error as { status?: number } | null)?.status;
      const fallbackable =
        status === 429 ||
        status === 402 ||
        status === 404 ||
        (typeof status === "number" && status >= 500) ||
        status === undefined ||
        error instanceof AssistantStreamError;

      if (hasSentContent() || !fallbackable || attempt === models.length - 1) {
        console.info(
          JSON.stringify({
            event: "assistant.model.error",
            requestId,
            model,
            status: status ?? null,
            code:
              error instanceof AssistantStreamError
                ? error.code
                : "PROVIDER_ERROR",
            durationMs: Date.now() - attemptStartedAt,
          }),
        );
        throw error;
      }

      console.info(
        JSON.stringify({
          event: "assistant.model.fallback",
          requestId,
          fromModel: model,
          toModel: models[attempt + 1],
          status: status ?? null,
          code:
            error instanceof AssistantStreamError
              ? error.code
              : "PROVIDER_ERROR",
          attempt: attempt + 1,
          durationMs: Date.now() - attemptStartedAt,
        }),
      );

      activeModelIndex = attempt + 1;
    } finally {
      if (turnTimer) clearTimeout(turnTimer);
      signal.removeEventListener("abort", onOuterAbort);
    }
  }

  throw new AssistantStreamError(
    "PROVIDER_UNAVAILABLE",
    "O assistente está indisponível no momento.",
    true,
  );
}
