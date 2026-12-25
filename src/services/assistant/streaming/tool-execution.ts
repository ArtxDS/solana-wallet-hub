import { safeToolErrorMessage } from "../errors";
import { executeTool } from "../tools/execute-tool";
import type { AssistantContext } from "../schemas";
import { TOOL_TIMEOUT_MS } from "../config";
import {
  isAbortError,
  OperationTimeoutError,
  withAbortableTimeout,
} from "@/utils/timeout";

export type ParsedToolCall = {
  id: string;
  name: string;
  input: Record<string, unknown>;
};

export type ToolExecutionResult =
  | {
      status: "completed";
      parsed: ParsedToolCall;
      output: unknown;
      isError: boolean;
      hasSideEffect: boolean;
    }
  | { status: "cancelled" };

export const FAUCET_TOOL_NAME = "request_devnet_faucet";

export function hasSideEffectRisk(toolName: string): boolean {
  return toolName === FAUCET_TOOL_NAME;
}

export function parseToolInput(rawInput: string): Record<string, unknown> {
  let input: unknown = {};
  try {
    input = JSON.parse(rawInput || "{}");
  } catch {
    input = {};
  }
  if (!input || typeof input !== "object" || Array.isArray(input)) input = {};
  return input as Record<string, unknown>;
}

type ExecuteAssistantToolOptions = {
  tool: { id: string; name: string; input: string };
  context: AssistantContext;
  requestIp?: string;
  signal: AbortSignal;
  isCancelled: () => boolean;
  requestId?: string;
  runId: string;
};

export async function executeAssistantTool({
  tool,
  context,
  requestIp,
  signal,
  isCancelled,
  requestId,
  runId,
}: ExecuteAssistantToolOptions): Promise<ToolExecutionResult> {
  const toolInput = parseToolInput(tool.input);
  const parsed: ParsedToolCall = {
    id: tool.id,
    name: tool.name,
    input: toolInput,
  };

  let output: unknown;
  let isError = false;
  const toolStartedAt = Date.now();
  const toolController = new AbortController();
  const onStreamAbort = () => toolController.abort();
  let toolTimer: ReturnType<typeof setTimeout> | undefined;

  signal.addEventListener("abort", onStreamAbort, { once: true });

  try {
    if (TOOL_TIMEOUT_MS > 0) {
      toolTimer = setTimeout(() => {
        toolController.abort();
      }, TOOL_TIMEOUT_MS);
    }

    output = await withAbortableTimeout(
      executeTool(tool.name, toolInput, context, {
        requestIp,
        signal: toolController.signal,
      }),
      TOOL_TIMEOUT_MS,
      toolController.signal,
    );
  } catch (error) {
    if (signal.aborted || isCancelled()) return { status: "cancelled" };

    if (toolController.signal.aborted && !isAbortError(error)) {
      output = safeToolErrorMessage(
        new OperationTimeoutError("A operação demorou mais que o esperado."),
      );
      isError = true;
    } else if (isAbortError(error)) {
      return { status: "cancelled" };
    } else {
      output = safeToolErrorMessage(error);
      isError = true;
    }
  } finally {
    if (toolTimer) clearTimeout(toolTimer);
    signal.removeEventListener("abort", onStreamAbort);
    console.info(
      JSON.stringify({
        event: "assistant.tool",
        requestId,
        runId,
        tool: tool.name,
        durationMs: Date.now() - toolStartedAt,
        isError,
        cancelled: signal.aborted,
      }),
    );
  }

  return {
    status: "completed",
    parsed,
    output,
    isError,
    hasSideEffect: hasSideEffectRisk(tool.name),
  };
}
