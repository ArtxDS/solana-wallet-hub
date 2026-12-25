import type Anthropic from "@anthropic-ai/sdk";

type StreamEvent = Record<string, unknown>;

export type AnthropicStreamFactory = (
  params: { model: string; messages: Anthropic.MessageParam[] },
) =>
  | AsyncGenerator<StreamEvent>
  | Promise<AsyncGenerator<StreamEvent>>;

export function textStream(text: string): AsyncGenerator<StreamEvent> {
  return (async function* () {
    yield {
      type: "content_block_start",
      index: 0,
      content_block: { type: "text", text: "" },
    };
    yield {
      type: "content_block_delta",
      index: 0,
      delta: { type: "text_delta", text },
    };
    yield { type: "content_block_stop", index: 0 };
    yield {
      type: "message_delta",
      delta: { stop_reason: "end_turn" },
      usage: { output_tokens: 1 },
    };
  })();
}

export function toolUseStream(
  tool: { id: string; name: string; input?: string } = {
    id: "tool-1",
    name: "get_balance",
    input: "{}",
  },
): AsyncGenerator<StreamEvent> {
  return (async function* () {
    yield {
      type: "content_block_start",
      index: 0,
      content_block: {
        type: "tool_use",
        id: tool.id,
        name: tool.name,
        input: {},
      },
    };
    if (tool.input) {
      yield {
        type: "content_block_delta",
        index: 0,
        delta: { type: "input_json_delta", partial_json: tool.input },
      };
    }
    yield { type: "content_block_stop", index: 0 };
    yield {
      type: "message_delta",
      delta: { stop_reason: "tool_use" },
      usage: { output_tokens: 0 },
    };
  })();
}

export function createAnthropicClient(
  factory: AnthropicStreamFactory,
): Anthropic {
  return {
    messages: {
      create: async (params: {
        model: string;
        messages: Anthropic.MessageParam[];
      }) => factory(params),
    },
  } as unknown as Anthropic;
}

export function createFailingAnthropicClient(
  error: unknown,
): Anthropic {
  return {
    messages: {
      create: async () => {
        throw error;
      },
    },
  } as unknown as Anthropic;
}
