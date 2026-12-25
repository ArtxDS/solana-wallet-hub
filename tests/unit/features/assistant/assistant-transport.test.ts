// @vitest-environment node
import { describe, expect, it } from "vitest";
import type { AssistantEvent, AssistantRequest } from "@artxds/widget-kit/assistant/transport";
import { MockTransport } from "@artxds/widget-kit/assistant/transport";
import { ReliableAssistantTransport, toClientAssistantError } from "@/features/assistant/lib/assistantTransport";

async function collectEvents(stream: AsyncIterable<AssistantEvent>): Promise<AssistantEvent[]> {
  const events: AssistantEvent[] = [];
  for await (const event of stream) events.push(event);
  return events;
}

describe("ReliableAssistantTransport", () => {
  it("trims history before sending to the inner transport", async () => {
    let lastRequest: AssistantRequest | undefined;
    const inner = new MockTransport({
      script: (request) => {
        lastRequest = request;
        return [
          { type: "run-start", runId: "r" },
          { type: "run-end", runId: "r", status: "completed" },
        ];
      },
    });
    const transport = new ReliableAssistantTransport(inner, 4);
    const messages = Array.from({ length: 10 }, (_, i) => ({
      id: `m${i}`,
      role: i % 2 === 0 ? ("user" as const) : ("assistant" as const),
      parts: [{ type: "text" as const, id: `p${i}`, text: `msg ${i}` }],
      status: "complete" as const,
    }));

    await collectEvents(
      transport.send({ protocolVersion: "1", messages }, {}),
    );

    expect(lastRequest?.messages.length).toBeLessThanOrEqual(4);
    expect(lastRequest?.messages[lastRequest!.messages.length - 1]?.role).toBe("assistant");
  });

  it("maps transport errors to safe client messages", async () => {
    const inner = new MockTransport({
      error: {
        code: "transport",
        message: "Assistant request failed with HTTP 503.",
        details: { status: 503, body: '{"error":"Servidor ocupado"}' },
      },
    });
    const transport = new ReliableAssistantTransport(inner);
    await expect(
      collectEvents(transport.send({ protocolVersion: "1", messages: [] }, {})),
    ).rejects.toMatchObject({
      code: "transport",
      message: "Servidor ocupado",
      retryable: true,
    });
  });
});

describe("toClientAssistantError", () => {
  it("maps aborted errors without retry", () => {
    expect(toClientAssistantError({ code: "aborted", message: "Assistant request aborted.", retryable: false })).toMatchObject({
      code: "aborted",
      message: "Solicitação cancelada.",
      retryable: false,
    });
  });

  it("maps timeouts as retryable", () => {
    expect(toClientAssistantError({ code: "timeout", message: "Assistant request timed out after 60000ms.", retryable: true })).toMatchObject({
      code: "timeout",
      message: "O assistente demorou demais para responder. Tente novamente.",
      retryable: true,
    });
  });
});
