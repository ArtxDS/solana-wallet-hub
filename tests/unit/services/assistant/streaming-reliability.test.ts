import { describe, expect, it, vi } from "vitest";
import { createAssistantStreamResponse } from "@/services/assistant/streaming/assistant-stream";
import {
  createAnthropicClient,
  toolUseStream,
} from "@tests/support/mocks/anthropic";

const mocks = vi.hoisted(() => ({
  executeTool: vi.fn(),
  capturedSignal: undefined as AbortSignal | undefined,
}));

vi.mock("@/services/assistant/tools/execute-tool", () => ({
  executeTool: mocks.executeTool,
}));

describe("streaming reliability", () => {
  it("does not enqueue tool results after cancellation", async () => {
    mocks.executeTool.mockImplementation(
      async (_name, _input, _context, runtime) => {
        mocks.capturedSignal = runtime.signal;
        return new Promise((resolve) => {
          runtime.signal?.addEventListener("abort", () => resolve("aborted"), {
            once: true,
          });
        });
      },
    );

    const client = createAnthropicClient(async () => toolUseStream());
    const response = createAssistantStreamResponse(
      client,
      [{ role: "user", content: "saldo" }],
      {},
      { model: "test-model" },
    );
    const reader = response.body!.getReader();
    await reader.read();
    await new Promise((resolve) => setTimeout(resolve, 20));
    await reader.cancel("user stopped");
    await new Promise((resolve) => setTimeout(resolve, 20));

    expect(mocks.capturedSignal?.aborted).toBe(true);
  });

  it("reports interrupted provider streams", async () => {
    const client = createAnthropicClient(async () =>
      (async function* () {
        yield {
          type: "content_block_start",
          index: 0,
          content_block: { type: "text", text: "" },
        };
      })(),
    );

    const response = createAssistantStreamResponse(
      client,
      [{ role: "user", content: "olá" }],
      {},
      { model: "test-model" },
    );
    const text = await response.text();

    expect(text).toContain('"code":"STREAM_INTERRUPTED"');
    expect(text).toContain('"status":"error"');
  });

  it("reports empty provider responses", async () => {
    const client = createAnthropicClient(async () =>
      (async function* () {
        yield {
          type: "message_delta",
          delta: { stop_reason: "end_turn" },
        };
      })(),
    );

    const response = createAssistantStreamResponse(
      client,
      [{ role: "user", content: "olá" }],
      {},
      { model: "test-model" },
    );
    const text = await response.text();

    expect(text).toContain('"code":"EMPTY_RESPONSE"');
  });

  it("reports max_tokens as a safe non-retryable error", async () => {
    const client = createAnthropicClient(async () =>
      (async function* () {
        yield {
          type: "content_block_start",
          index: 0,
          content_block: { type: "text", text: "" },
        };
        yield {
          type: "content_block_delta",
          index: 0,
          delta: { type: "text_delta", text: "parcial" },
        };
        yield { type: "content_block_stop", index: 0 };
        yield {
          type: "message_delta",
          delta: { stop_reason: "max_tokens" },
        };
      })(),
    );

    const response = createAssistantStreamResponse(
      client,
      [{ role: "user", content: "longo" }],
      {},
      { model: "test-model" },
    );
    const text = await response.text();

    expect(text).toContain('"code":"RESPONSE_TOO_LONG"');
    expect(text).toContain('"retryable":false');
  });
});
