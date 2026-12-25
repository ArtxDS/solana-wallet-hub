import type Anthropic from "@anthropic-ai/sdk";
import { AssistantStreamError } from "../errors";

export type ToolUse = { id: string; name: string; input: string };
export type AnthropicTurn = { messageId: string; fullText: string; finishReason: string; toolUses: ToolUse[] };

export async function streamAnthropicTurn(
  client: Anthropic,
  params: {
    model: string;
    system: string;
    messages: Anthropic.MessageParam[];
    tools: Anthropic.Tool[];
    signal?: AbortSignal;
  },
  enqueue: (event: Record<string, unknown>) => void,
): Promise<AnthropicTurn> {
  const messageId = crypto.randomUUID();
  const partId = crypto.randomUUID();
  let emittedMessageStart = false;
  let emittedPartStart = false;
  let fullText = "";
  let finishReason = "end_turn";
  let sawMessageDelta = false;
  const toolUses: ToolUse[] = [];
  let currentToolId: string | null = null;
  let currentToolName: string | null = null;
  let currentToolInput = "";

  const startMessage = () => {
    if (!emittedMessageStart) {
      enqueue({ type: "message-start", messageId, role: "assistant" });
      emittedMessageStart = true;
    }
  };
  const startText = () => {
    startMessage();
    if (!emittedPartStart) {
      enqueue({ type: "part-start", messageId, part: { type: "text", id: partId, text: "", format: "markdown" } });
      emittedPartStart = true;
    }
  };

  const response = await client.messages.create({
    model: params.model,
    max_tokens: 512,
    system: params.system,
    tools: params.tools,
    messages: params.messages,
    stream: true,
  }, params.signal ? { signal: params.signal } : undefined);

  try {
    for await (const event of response) {
      if (event.type === "content_block_start") {
        if (event.content_block.type === "tool_use") {
          currentToolId = event.content_block.id;
          currentToolName = event.content_block.name;
          currentToolInput = "";
        }
      } else if (event.type === "content_block_delta") {
        if (event.delta.type === "text_delta") {
          fullText += event.delta.text;
          startText();
          enqueue({ type: "text-delta", messageId, partId, delta: event.delta.text });
        } else if (event.delta.type === "input_json_delta") {
          currentToolInput += event.delta.partial_json;
        }
      } else if (event.type === "content_block_stop") {
        if (currentToolId && currentToolName) {
          toolUses.push({ id: currentToolId, name: currentToolName, input: currentToolInput });
          currentToolId = null;
          currentToolName = null;
          currentToolInput = "";
        }
      } else if (event.type === "message_delta") {
        sawMessageDelta = true;
        finishReason = event.delta.stop_reason ?? "end_turn";
      } else if ((event as { type?: string }).type === "error") {
        throw new Error("Provider stream returned an error event.");
      }
    }
  } finally {
    if (emittedMessageStart) {
      enqueue({ type: "message-end", messageId, finishReason });
    }
  }

  if (!sawMessageDelta) {
    throw new AssistantStreamError("STREAM_INTERRUPTED", "A resposta do assistente foi interrompida pelo provedor.", true);
  }
  if (!fullText.trim() && toolUses.length === 0) {
    throw new AssistantStreamError("EMPTY_RESPONSE", "O assistente não retornou uma resposta. Tente novamente.", true);
  }

  return { messageId, fullText, finishReason, toolUses };
}

