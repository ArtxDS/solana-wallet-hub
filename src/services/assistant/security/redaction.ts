import type { AssistantMessage } from "../schemas";
import { containsSeedPhrase } from "./seed-phrase";

export const SENSITIVE_DATA_PLACEHOLDER = "[conteúdo sensível removido]";

export function assistantMessageText(message: AssistantMessage): string {
  return message.parts
    .filter((part) => part.type === "text")
    .map((part) => part.type === "text" ? part.text : "")
    .join("\n");
}

export function redactSensitiveMessages(messages: AssistantMessage[]): AssistantMessage[] {
  return messages.map((message) => {
    if (!containsSeedPhrase(assistantMessageText(message))) return message;

    let replaced = false;
    const parts = message.parts.map((part) => {
      if (part.type !== "text") return part;

      if (replaced) return { ...part, text: "" };
      replaced = true;
      return { ...part, text: SENSITIVE_DATA_PLACEHOLDER };
    });

    return { ...message, parts };
  });
}
