import { describe, expect, it } from "vitest";
import { limitAssistantHistory } from "@/lib/assistant/history";
import type { AssistantMessage } from "@/services/assistant/schemas";
import { textMessage } from "@tests/support/fixtures/assistant";

describe("limitAssistantHistory", () => {
  it("keeps latest user turn when over the limit", () => {
    const messages: AssistantMessage[] = [];
    for (let i = 0; i < 10; i += 1) {
      messages.push(textMessage(`u${i}`, "user", `mensagem ${i}`));
    }
    const limited = limitAssistantHistory(messages, 3);
    expect(limited.length).toBe(3);
    expect(limited[0]?.role).toBe("user");
    expect(limited[limited.length - 1]?.role).toBe("user");
    expect((limited[2] as AssistantMessage).parts[0].type).toBe("text");
  });
});
