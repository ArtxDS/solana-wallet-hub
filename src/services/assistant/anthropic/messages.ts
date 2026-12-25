import type Anthropic from "@anthropic-ai/sdk";
import { limitAssistantHistory } from "@/lib/assistant/history";
import { MAX_MESSAGES, MAX_TOOL_RESULT_LENGTH } from "../config";
import type { AssistantMessage } from "../schemas";
import { assistantMessageText, redactSensitiveMessages } from "../security/redaction";

type ToolCallPart = Extract<AssistantMessage["parts"][number], { type: "tool-call" }>;
type ToolResultPart = Extract<AssistantMessage["parts"][number], { type: "tool-result" }>;
type ContentBlocks = Anthropic.ContentBlockParam[];
type MessageContent = Anthropic.MessageParam["content"];

function contentBlocks(content: MessageContent): ContentBlocks {
  if (typeof content === "string") {
    return content.length > 0 ? [{ type: "text", text: content }] : [];
  }
  return content;
}

function appendMessage(
  result: Anthropic.MessageParam[],
  role: "user" | "assistant",
  content: MessageContent,
): void {
  const blocks = contentBlocks(content);
  if (blocks.length === 0) return;

  const previous = result[result.length - 1];
  if (previous?.role !== role) {
    result.push({ role, content });
    return;
  }

  if (typeof previous.content === "string" && typeof content === "string") {
    previous.content = `${previous.content}\n\n${content}`;
    return;
  }

  previous.content = [...contentBlocks(previous.content), ...blocks];
}

function toolCallInput(part: ToolCallPart): Record<string, unknown> {
  const input = (part as { input?: unknown }).input;
  if (!input || typeof input !== "object" || Array.isArray(input)) return {};
  return input as Record<string, unknown>;
}

function toolResultContent(part: ToolResultPart): string {
  let content = "null";
  try {
    content = JSON.stringify((part as { output?: unknown }).output ?? null) ?? "null";
  } catch {
    content = '"resultado não serializável"';
  }

  if (content.length <= MAX_TOOL_RESULT_LENGTH) return content;
  return `${content.slice(0, MAX_TOOL_RESULT_LENGTH)}…[truncado]`;
}

function toolResultIsError(part: ToolResultPart): boolean {
  const status = (part as { status?: unknown }).status;
  return Boolean((part as { isError?: unknown }).isError) ||
    status === "failed" ||
    status === "cancelled";
}

function isToolResultOnly(message: Anthropic.MessageParam): boolean {
  return Array.isArray(message.content) &&
    message.content.length > 0 &&
    message.content.every((block) => block.type === "tool_result");
}

export function widgetMessagesToAnthropic(messages: AssistantMessage[]): Anthropic.MessageParam[] {
  const history = limitAssistantHistory(redactSensitiveMessages(messages), MAX_MESSAGES);
  const resultsByCallId = new Map<string, ToolResultPart>();
  const callIds = new Set<string>();

  for (const message of history) {
    for (const part of message.parts) {
      if (part.type === "tool-result" && !resultsByCallId.has(part.toolCallId)) {
        resultsByCallId.set(part.toolCallId, part);
      } else if (part.type === "tool-call") {
        callIds.add(part.toolCallId);
      }
    }
  }

  const result: Anthropic.MessageParam[] = [];
  const emittedCalls = new Set<string>();
  const emittedResults = new Set<string>();

  for (const message of history) {
    if (message.role === "user") {
      const text = assistantMessageText(message).trim();
      if (text) appendMessage(result, "user", text);
      continue;
    }

    if (message.role === "tool") {
      const resultBlocks: ContentBlocks = [];
      for (const part of message.parts) {
        if (part.type !== "tool-result") continue;
        if (!callIds.has(part.toolCallId) || emittedResults.has(part.toolCallId)) continue;
        emittedResults.add(part.toolCallId);
        resultBlocks.push({
          type: "tool_result",
          tool_use_id: part.toolCallId,
          content: toolResultContent(part),
          is_error: toolResultIsError(part),
        });
      }
      if (resultBlocks.length > 0) appendMessage(result, "user", resultBlocks);
      continue;
    }

    if (message.role !== "assistant") continue;

    const text = assistantMessageText(message).trim();
    const callBlocks: ContentBlocks = [];
    const resultBlocks: ContentBlocks = [];
    const pairedCalls: ToolCallPart[] = [];

    for (const part of message.parts) {
      if (part.type !== "tool-call") continue;
      const toolResult = resultsByCallId.get(part.toolCallId);
      if (!toolResult) continue;
      pairedCalls.push(part);
      if (emittedCalls.has(part.toolCallId)) continue;
      emittedCalls.add(part.toolCallId);
      callBlocks.push({
        type: "tool_use",
        id: part.toolCallId,
        name: part.name,
        input: toolCallInput(part),
      });
    }

    if (text || callBlocks.length > 0) {
      const blocks: ContentBlocks = text
        ? [{ type: "text", text }, ...callBlocks]
        : callBlocks;
      appendMessage(
        result,
        "assistant",
        blocks.length === 1 && blocks[0]?.type === "text" ? blocks[0].text : blocks,
      );
    }

    for (const call of pairedCalls) {
      const toolResult = resultsByCallId.get(call.toolCallId);
      if (!toolResult || emittedResults.has(call.toolCallId)) continue;
      emittedResults.add(call.toolCallId);
      resultBlocks.push({
        type: "tool_result",
        tool_use_id: call.toolCallId,
        content: toolResultContent(toolResult),
        is_error: toolResultIsError(toolResult),
      });
    }
    if (resultBlocks.length > 0) appendMessage(result, "user", resultBlocks);
  }

  while (result.length > 0 && (result[0]?.role === "assistant" || isToolResultOnly(result[0]))) {
    result.shift();
  }

  return result;
}
