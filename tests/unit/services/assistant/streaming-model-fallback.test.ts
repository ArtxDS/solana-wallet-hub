import { describe, expect, it } from "vitest";
import { createAssistantStreamResponse } from "@/services/assistant/streaming/assistant-stream";
import {
  createAnthropicClient,
  textStream,
} from "@tests/support/mocks/anthropic";

const PRIMARY = "primary-model";
const FALLBACK = "fallback-model";

function providerError(status: number, message: string) {
  return Object.assign(new Error(message), { status });
}

describe("model fallback", () => {
  it("uses the primary model when it succeeds", async () => {
    const models: string[] = [];
    const client = createAnthropicClient(async (params) => {
      models.push(params.model);
      return textStream("ok");
    });

    const response = createAssistantStreamResponse(
      client,
      [{ role: "user", content: "olá" }],
      {},
      { models: [PRIMARY, FALLBACK] },
    );
    const text = await response.text();

    expect(models).toEqual([PRIMARY]);
    expect(text).toContain('"delta":"ok"');
    expect(text).toContain('"status":"completed"');
  });

  it("falls back on HTTP 429", async () => {
    const models: string[] = [];
    const client = createAnthropicClient(async (params) => {
      models.push(params.model);
      if (params.model === PRIMARY) {
        throw providerError(429, "rate limited");
      }
      return textStream("fallback ok");
    });

    const response = createAssistantStreamResponse(
      client,
      [{ role: "user", content: "olá" }],
      {},
      { models: [PRIMARY, FALLBACK] },
    );
    const text = await response.text();

    expect(models).toEqual([PRIMARY, FALLBACK]);
    expect(text).toContain('"delta":"fallback ok"');
    expect(text).toContain('"status":"completed"');
  });

  it("falls back when the first two models fail", async () => {
    const THIRD = "third-model";
    const models: string[] = [];
    const client = createAnthropicClient(async (params) => {
      models.push(params.model);
      if (params.model === PRIMARY || params.model === FALLBACK) {
        throw providerError(503, "unavailable");
      }
      return textStream("third ok");
    });

    const response = createAssistantStreamResponse(
      client,
      [{ role: "user", content: "olá" }],
      {},
      { models: [PRIMARY, FALLBACK, THIRD] },
    );
    const text = await response.text();

    expect(models).toEqual([PRIMARY, FALLBACK, THIRD]);
    expect(text).toContain('"delta":"third ok"');
  });

  it("returns a friendly error when all models fail", async () => {
    const client = createAnthropicClient(async () => {
      throw providerError(503, "unavailable");
    });

    const response = createAssistantStreamResponse(
      client,
      [{ role: "user", content: "olá" }],
      {},
      { models: [PRIMARY, FALLBACK] },
    );
    const text = await response.text();

    expect(text).toContain('"code":"PROVIDER_UNAVAILABLE"');
    expect(text).toContain('"status":"error"');
  });

  it("does not fall back after content has started", async () => {
    const models: string[] = [];
    const client = createAnthropicClient(async (params) => {
      models.push(params.model);
      return (async function* () {
        yield {
          type: "content_block_start",
          index: 0,
          content_block: { type: "text", text: "" },
        };
        yield {
          type: "content_block_delta",
          index: 0,
          delta: { type: "text_delta", text: "partial" },
        };
        throw new Error("stream interrupted");
      })();
    });

    const response = createAssistantStreamResponse(
      client,
      [{ role: "user", content: "olá" }],
      {},
      { models: [PRIMARY, FALLBACK] },
    );
    const text = await response.text();

    expect(models).toEqual([PRIMARY]);
    expect(text).toContain('"delta":"partial"');
    expect(text).toContain('"status":"error"');
  });
});
