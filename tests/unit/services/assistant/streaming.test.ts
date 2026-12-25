import { describe, expect, it } from "vitest";
import type Anthropic from "@anthropic-ai/sdk";
import { createAssistantStreamResponse } from "@/services/assistant/streaming/assistant-stream";
import { createSeedWarningResponse } from "@/services/assistant/streaming/seed-warning";
import { ndjsonEvent } from "@/services/assistant/streaming/ndjson";
import { withTimeout } from "@/utils/timeout";
import {
  createAnthropicClient,
  createFailingAnthropicClient,
  textStream,
  toolUseStream,
} from "@tests/support/mocks/anthropic";

describe("streaming helpers", () => {
  it("serializes one JSON object per NDJSON line", () => {
    expect(ndjsonEvent({ type: "run-start", runId: "r1" })).toBe('{"type":"run-start","runId":"r1"}\n');
  });

  it("emits the complete seed warning protocol", async () => {
    const response = createSeedWarningResponse();
    expect(response.headers.get("Content-Type")).toBe("application/x-ndjson");
    const text = await response.text();
    const events = text.trim().split("\n").map((line) => JSON.parse(line) as { type: string; status?: string });
    expect(events.map((event) => event.type)).toEqual(["run-start", "message-start", "part-start", "text-delta", "message-end", "run-end"]);
    expect(events.at(-1)?.status).toBe("completed");
  });

  it("returns the fallback after a timeout", async () => {
    await expect(withTimeout(new Promise<number>(() => undefined), 1, -1)).resolves.toBe(-1);
  });

  it("returns provider failures in the NDJSON stream and closes it", async () => {
    const client = createFailingAnthropicClient(new Error("provider offline"));
    const response = createAssistantStreamResponse(client, [{ role: "user", content: "hello" }], {}, { model: "test-model" });
    const events = (await response.text()).trim().split("\n").map((line) => JSON.parse(line) as { type: string; runId?: string; status?: string; error?: { code?: string; message: string } });
    expect(events.map((event) => event.type)).toEqual(["run-start", "error", "run-end"]);
    expect(events[1]?.error?.code).toBe("INTERNAL_ERROR");
    expect(typeof events[1]?.error?.message).toBe("string");
    expect(events[1]?.error?.message).not.toBe("provider offline");
    expect(events[2]?.status).toBe("error");
  });

  it("executes tool calls, appends results to history, and streams the final turn", async () => {
    const histories: Anthropic.MessageParam[][] = [];
    let calls = 0;
    const client = createAnthropicClient(async (params) => {
      histories.push(params.messages);
      calls++;
      if (calls === 1) {
        return toolUseStream({ id: "tool-1", name: "unknown_tool", input: "{}" });
      }
      return textStream("done");
    });

    const response = createAssistantStreamResponse(client, [{ role: "user", content: "hello" }], {}, { model: "test-model" });
    const events = (await response.text()).trim().split("\n").map((line) => JSON.parse(line) as { type: string; isError?: boolean; delta?: string; runId?: string });
    expect(calls).toBe(2);
    expect(histories[1]).toHaveLength(3);
    expect(events.some((event) => event.type === "tool-result")).toBe(false);
    expect(events.some((event) => event.type === "text-delta" && event.delta === "done")).toBe(true);
    expect(events.map((event) => event.type)).toEqual([
      "run-start",
      "message-start",
      "part-start",
      "text-delta",
      "message-end",
      "run-end",
    ]);
    expect(events.at(-1)?.type).toBe("run-end");
  });

  it("emits a wallet authorization card when a tool requires authorization", async () => {
    let calls = 0;
    const client = createAnthropicClient(async () => {
      calls++;
      if (calls === 1) {
        return toolUseStream({
          id: "tool-auth",
          name: "prepare_transfer",
          input: JSON.stringify({
            to: "11111111111111111111111111111111",
            amountSol: 0.1,
          }),
        });
      }
      return textStream("assine a mensagem no painel");
    });

    const response = createAssistantStreamResponse(
      client,
      [{ role: "user", content: "envie 0.1 SOL" }],
      { network: "devnet" },
      { model: "test-model" },
    );
    const events = (await response.text())
      .trim()
      .split("\n")
      .map((line) => JSON.parse(line) as Record<string, unknown>);
    const authEvent = events.find(
      (event) =>
        event.type === "part-start" &&
        (event.part as { component?: string } | undefined)?.component ===
          "wallet-auth",
    );

    expect(authEvent).toBeTruthy();
    expect((authEvent?.part as { props?: { tool?: string } }).props?.tool).toBe(
      "prepare_transfer",
    );
    expect(events.at(-1)?.type).toBe("run-end");
  });

  it("caps model tool iterations at five", async () => {
    let calls = 0;
    const client = createAnthropicClient(async () => {
      calls++;
      return toolUseStream({ id: `tool-${calls}`, name: "unknown_tool", input: "{}" });
    });

    const response = createAssistantStreamResponse(client, [{ role: "user", content: "hello" }], {}, { model: "test-model" });
    const text = await response.text();
    expect(calls).toBe(5);
    expect(text.split('\n').filter((line) => line.includes('"type":"tool-call"'))).toHaveLength(0);
    expect(text.split('\n').filter((line) => line.includes('"type":"message-start"'))).toHaveLength(0);
    expect(text).toContain('"code":"TOOL_ITERATION_LIMIT"');
    expect(text).toContain('"status":"error"');
  });

  it("aborts the Anthropic request when the NDJSON reader cancels", async () => {
    let requestSignal: AbortSignal | undefined;
    const client = {
      messages: {
        create: async (_params: unknown, options?: { signal?: AbortSignal }) => {
          requestSignal = options?.signal;
          return new Promise<never>((_resolve, reject) => {
            options?.signal?.addEventListener("abort", () => reject(new Error("aborted")), { once: true });
          });
        },
      },
    } as unknown as Anthropic;

    const response = createAssistantStreamResponse(client, [{ role: "user", content: "hello" }], {}, { model: "test-model" });
    const reader = response.body!.getReader();
    await reader.read();
    await reader.cancel("user stopped");
    expect(requestSignal?.aborted).toBe(true);
  });
});
