import { describe, expect, it } from "vitest";
import {
  assistantMessageText,
  redactSensitiveMessages,
  SENSITIVE_DATA_PLACEHOLDER,
} from "@/services/assistant/security/redaction";
import { SEED_PHRASE } from "@tests/support/fixtures/solana";

describe("redactSensitiveMessages", () => {
  it("redacts sensitive text from every message in the history", () => {
    const messages = [
      {
        id: "u1",
        role: "user" as const,
        parts: [
          { type: "text" as const, id: "p1", text: `minha seed: ${SEED_PHRASE}` },
        ],
      },
      {
        id: "a1",
        role: "assistant" as const,
        parts: [{ type: "text" as const, id: "p2", text: "Entendi." }],
      },
      {
        id: "u2",
        role: "user" as const,
        parts: [
          { type: "text" as const, id: "p3", text: "Qual é o meu saldo?" },
        ],
      },
    ];

    const redacted = redactSensitiveMessages(messages);

    expect(assistantMessageText(redacted[0])).toBe(SENSITIVE_DATA_PLACEHOLDER);
    expect(redacted[1]).toBe(messages[1]);
    expect(redacted[2]).toBe(messages[2]);
    expect(JSON.stringify(redacted)).not.toContain(SEED_PHRASE);
  });

  it("redacts a mnemonic split across text parts", () => {
    const [message] = redactSensitiveMessages([
      {
        id: "u1",
        role: "user",
        parts: [
          {
            type: "text",
            id: "p1",
            text: "abandon ability able about above absent",
          },
          {
            type: "text",
            id: "p2",
            text: "absorb abstract absurd abuse access accident",
          },
        ],
      },
    ]);

    expect(message?.parts[0]).toMatchObject({
      type: "text",
      text: SENSITIVE_DATA_PLACEHOLDER,
    });
    expect(message?.parts[1]).toMatchObject({ type: "text", text: "" });
  });
});
