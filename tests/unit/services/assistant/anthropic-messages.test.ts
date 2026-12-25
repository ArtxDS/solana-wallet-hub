import { describe, expect, it } from "vitest";
import { widgetMessagesToAnthropic } from "@/services/assistant/anthropic/messages";
import { SENSITIVE_DATA_PLACEHOLDER } from "@/services/assistant/security/redaction";
import {
  textMessage,
  toolCallMessage,
  toolResultMessage,
} from "@tests/support/fixtures/assistant";
import { SEED_PHRASE } from "@tests/support/fixtures/solana";

describe("widgetMessagesToAnthropic", () => {
  it("converts simple text-only history", () => {
    const messages = widgetMessagesToAnthropic([
      textMessage("u1", "user", "saldo"),
      textMessage("a1", "assistant", "Seu saldo é 1 SOL"),
    ]);
    expect(messages).toEqual([
      { role: "user", content: "saldo" },
      { role: "assistant", content: "Seu saldo é 1 SOL" },
    ]);
  });

  it("keeps only non-empty user and assistant text in history", () => {
    const messages = widgetMessagesToAnthropic([
      { id: "u", role: "user", parts: [{ type: "text", id: "p", text: "hello" }] },
      { id: "t", role: "tool", parts: [] },
      { id: "a", role: "assistant", parts: [{ type: "buttons", id: "b", buttons: [] }] },
      { id: "a2", role: "assistant", parts: [{ type: "text", id: "p2", text: "reply" }] },
    ]);
    expect(messages).toEqual([
      { role: "user", content: "hello" },
      { role: "assistant", content: "reply" },
    ]);
  });

  it("redacts sensitive values from older history before provider conversion", () => {
    const messages = widgetMessagesToAnthropic([
      {
        id: "u1",
        role: "user",
        parts: [{ type: "text", id: "p1", text: `Minha seed é ${SEED_PHRASE}` }],
      },
      {
        id: "a1",
        role: "assistant",
        parts: [{ type: "text", id: "p2", text: "Entendi." }],
      },
      {
        id: "u2",
        role: "user",
        parts: [{ type: "text", id: "p3", text: "Qual é o meu saldo?" }],
      },
    ]);

    expect(messages).toEqual([
      { role: "user", content: SENSITIVE_DATA_PLACEHOLDER },
      { role: "assistant", content: "Entendi." },
      { role: "user", content: "Qual é o meu saldo?" },
    ]);
    expect(JSON.stringify(messages)).not.toContain(SEED_PHRASE);
  });

  it("preserves paired tool calls and results", () => {
    const messages = widgetMessagesToAnthropic([
      textMessage("u1", "user", "Qual é meu saldo?"),
      toolCallMessage("a1", "tool-1", "get_balance", {}),
      toolResultMessage("a2", "tool-1", { balanceSol: 1.5 }, "completed"),
      textMessage("a3", "assistant", "Seu saldo é 1,5 SOL."),
      textMessage("u2", "user", "Obrigado"),
    ]);
    expect(messages).toEqual([
      { role: "user", content: "Qual é meu saldo?" },
      {
        role: "assistant",
        content: [
          { type: "tool_use", id: "tool-1", name: "get_balance", input: {} },
        ],
      },
      {
        role: "user",
        content: [
          {
            type: "tool_result",
            tool_use_id: "tool-1",
            content: '{"balanceSol":1.5}',
            is_error: false,
          },
        ],
      },
      { role: "assistant", content: "Seu saldo é 1,5 SOL." },
      { role: "user", content: "Obrigado" },
    ]);
  });

  it("drops orphan tool results and unpaired tool calls", () => {
    const messages = widgetMessagesToAnthropic([
      textMessage("u1", "user", "oi"),
      toolResultMessage("a1", "missing-call", { ok: true }),
      toolCallMessage("a2", "tool-2", "get_balance", {}),
      textMessage("a3", "assistant", "texto sem chamada valida"),
    ]);
    expect(messages).toEqual([
      { role: "user", content: "oi" },
      { role: "assistant", content: "texto sem chamada valida" },
    ]);
  });

  it("limits history to the latest user turns", () => {
    const messages = widgetMessagesToAnthropic(
      Array.from({ length: 25 }, (_, index) => [
        textMessage(`u${index}`, "user", `mensagem ${index}`),
        textMessage(`a${index}`, "assistant", `resposta ${index}`),
      ]).flat(),
    );
    expect(messages.length).toBeLessThanOrEqual(20);
    expect(messages[0]?.role).toBe("user");
    expect(messages.at(-1)?.role).toBe("assistant");
    const texts = messages.map((message) =>
      typeof message.content === "string"
        ? message.content
        : String(message.content),
    );
    expect(texts.some((text) => text.includes("mensagem 24"))).toBe(true);
  });
});
