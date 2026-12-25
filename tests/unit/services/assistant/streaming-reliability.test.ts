import { afterEach, describe, expect, it, vi } from "vitest";
import { TOOL_TIMEOUT_MS } from "@/services/assistant/config";
import { createAssistantStreamResponse } from "@/services/assistant/streaming/assistant-stream";
import {
  createAnthropicClient,
  textStream,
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
  afterEach(() => {
    vi.useRealTimers();
  });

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

  it("tells the model about a tool timeout and finishes the run", async () => {
    vi.useFakeTimers();
    mocks.executeTool.mockImplementation(() => new Promise(() => {}));

    const requests: string[] = [];
    const client = createAnthropicClient(async ({ messages }) => {
      requests.push(JSON.stringify(messages));
      return requests.length === 1 ? toolUseStream() : textStream("Tente de novo.");
    });
    const response = createAssistantStreamResponse(
      client,
      [{ role: "user", content: "saldo" }],
      {},
      { model: "test-model" },
    );

    const pending = response.text();
    await vi.advanceTimersByTimeAsync(TOOL_TIMEOUT_MS + 1000);
    const text = await pending;

    expect(requests[1]).toContain("demorou mais que o esperado");
    expect(text).toContain("Tente de novo.");
    expect(text).toContain('"type":"run-end"');
    expect(text).toContain('"status":"completed"');
  });

  it("reports the provider failure after a faucet proposal", async () => {
    mocks.executeTool.mockResolvedValue({ proposal: true, address: "wallet" });

    let calls = 0;
    const client = createAnthropicClient(async () => {
      calls += 1;
      if (calls === 1) {
        return toolUseStream({ id: "tool-1", name: "request_devnet_faucet", input: "{}" });
      }
      throw Object.assign(new Error("provider down"), { status: 500 });
    });
    const response = createAssistantStreamResponse(
      client,
      [{ role: "user", content: "faucet" }],
      {},
      { model: "test-model" },
    );
    const text = await response.text();

    expect(text).toContain('"code":"PROVIDER_UNAVAILABLE"');
    expect(text).not.toContain("pode ter sido concluída");
  });
});
