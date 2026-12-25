import type Anthropic from "@anthropic-ai/sdk";
import { MAX_TOOL_ITERATIONS } from "../config";
import type { AssistantContext } from "../schemas";
import {
  AssistantStreamError,
  toSafeStreamError,
} from "../errors";
import { throwIfAborted } from "@/utils/timeout";
import { createNdjsonResponse } from "./ndjson";
import { runProviderTurn } from "./provider-turn";
import { createStreamEmitter } from "./stream-events";
import { executeAssistantTool } from "./tool-execution";
import {
  emitFaucetProposal,
  emitTransferProposal,
  emitWalletAuthRequest,
  isWalletAuthRequiredOutput,
} from "./tool-proposals";

export type AssistantStreamRuntime = {
  model?: string;
  models?: string[];
  requestIp?: string;
  requestId?: string;
  startedAt?: number;
  walletSessionId?: string;
};

const TRANSFER_TOOL_NAME = "prepare_transfer";
const FAUCET_TOOL_NAME = "request_devnet_faucet";

export function createAssistantStreamResponse(
  client: Anthropic,
  initialMessages: Anthropic.MessageParam[],
  context: AssistantContext,
  runtime: AssistantStreamRuntime,
): Response {
  const runId = crypto.randomUUID();
  const encoder = new TextEncoder();
  const abortController = new AbortController();
  let finalStatus = "completed";
  let sideEffectRisk = false;
  let markCancelled: (() => void) | null = null;

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const emitter = createStreamEmitter(controller, encoder);
      markCancelled = emitter.cancel;
      const enqueue = (event: Record<string, unknown>) => emitter.enqueue(event);

      if (!enqueue({ type: "run-start", runId })) return;

      let models = runtime.models ?? [];
      if (models.length === 0 && runtime.model) {
        models = [runtime.model];
      }
      let activeModelIndex = 0;

      try {
        if (models.length === 0) {
          throw new AssistantStreamError(
            "PROVIDER_UNAVAILABLE",
            "O assistente está indisponível no momento.",
            true,
          );
        }

        let messages = [...initialMessages];
        let finished = false;

        for (let iteration = 0; iteration < MAX_TOOL_ITERATIONS; iteration += 1) {
          throwIfAborted(abortController.signal);

          const providerTurn = await runProviderTurn({
            client,
            models,
            startIndex: activeModelIndex,
            messages,
            context,
            signal: abortController.signal,
            enqueue,
            hasSentContent: emitter.hasSentContent,
            isCancelled: emitter.isCancelled,
            requestId: runtime.requestId,
          });

          if (providerTurn.status === "cancelled") return;
          activeModelIndex = providerTurn.activeModelIndex;
          const turn = providerTurn.turn;

          if (turn.finishReason === "max_tokens") {
            throw new AssistantStreamError(
              "RESPONSE_TOO_LONG",
              "A resposta ficou muito longa. Tente reformular a pergunta.",
              false,
            );
          }
          if (turn.finishReason === "refusal") {
            throw new AssistantStreamError(
              "PROVIDER_REFUSAL",
              "Não foi possível gerar uma resposta para essa solicitação.",
              false,
            );
          }
          if (turn.toolUses.length === 0) {
            if (
              turn.finishReason !== "end_turn" &&
              turn.finishReason !== "stop_sequence"
            ) {
              throw new AssistantStreamError(
                "STREAM_INTERRUPTED",
                "A resposta do assistente foi interrompida pelo provedor.",
                true,
              );
            }
            finished = true;
            break;
          }
          if (turn.finishReason !== "tool_use" && turn.finishReason !== "end_turn") {
            throw new AssistantStreamError(
              "STREAM_INTERRUPTED",
              "A resposta do assistente foi interrompida pelo provedor.",
              true,
            );
          }

          const toolResults: Anthropic.ToolResultBlockParam[] = [];
          const parsedTools: Array<{
            id: string;
            name: string;
            input: Record<string, unknown>;
          }> = [];

          for (const tool of turn.toolUses) {
            throwIfAborted(abortController.signal);

            const execution = await executeAssistantTool({
              tool,
              context,
              requestIp: runtime.requestIp,
              signal: abortController.signal,
              isCancelled: emitter.isCancelled,
              requestId: runtime.requestId,
              runId,
            });

            if (execution.status === "cancelled") return;

            parsedTools.push(execution.parsed);
            if (execution.hasSideEffect) sideEffectRisk = true;

            throwIfAborted(abortController.signal);

            if (execution.isError && isWalletAuthRequiredOutput(execution.output)) {
              emitWalletAuthRequest(enqueue, tool.id, tool.name, context);
            }

            if (!execution.isError && execution.output && typeof execution.output === "object") {
              const proposal = execution.output as {
                to?: string;
                amountSol?: number;
                address?: string;
                estimatedFeeSol?: number;
                network?: string;
              };

              if (tool.name === TRANSFER_TOOL_NAME) {
                emitTransferProposal(enqueue, tool.id, proposal, context);
              }

              if (
                tool.name === FAUCET_TOOL_NAME &&
                typeof proposal.address === "string"
              ) {
                emitFaucetProposal(enqueue, tool.id, proposal.address);
              }
            }

            toolResults.push({
              type: "tool_result",
              tool_use_id: tool.id,
              content: JSON.stringify(execution.output) ?? "null",
              is_error: execution.isError,
            });
          }

          messages = [
            ...messages,
            {
              role: "assistant",
              content: [
                ...(turn.fullText
                  ? [{ type: "text" as const, text: turn.fullText }]
                  : []),
                ...parsedTools.map((tool) => ({
                  type: "tool_use" as const,
                  id: tool.id,
                  name: tool.name,
                  input: tool.input,
                })),
              ],
            },
            { role: "user", content: toolResults },
          ];
        }

        if (!finished) {
          finalStatus = "error";
          throw new AssistantStreamError(
            "TOOL_ITERATION_LIMIT",
            "O assistente atingiu o limite de etapas desta solicitação. Tente reformular o pedido.",
            false,
          );
        }

        enqueue({ type: "run-end", runId, status: "completed" });
      } catch (error) {
        finalStatus = "error";
        if (abortController.signal.aborted || emitter.isCancelled()) {
          finalStatus = "cancelled";
          return;
        }

        const safe = toSafeStreamError(error, { sideEffectRisk });
        enqueue({
          type: "error",
          error: {
            code: safe.code,
            message: safe.message,
            retryable: safe.retryable,
            ...(sideEffectRisk ? { details: { side_effect_risk: true } } : {}),
          },
        });
        enqueue({ type: "run-end", runId, status: "error" });
      } finally {
        try {
          controller.close();
        } catch {
        }
        console.info(
          JSON.stringify({
            event: "assistant.stream",
            requestId: runtime.requestId,
            runId,
            model: models[activeModelIndex],
            status: finalStatus,
            durationMs: Date.now() - (runtime.startedAt ?? Date.now()),
            cancelled: emitter.isCancelled(),
          }),
        );
      }
    },
    cancel(reason) {
      markCancelled?.();
      abortController.abort(reason);
    },
  });

  return createNdjsonResponse(stream, true);
}
