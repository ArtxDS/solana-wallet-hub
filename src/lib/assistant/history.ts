export const MAX_PROVIDER_HISTORY_MESSAGES = 20;
export const MAX_CLIENT_HISTORY_MESSAGES = 40;
export const MAX_REQUEST_HISTORY_MESSAGES = 100;

export type AssistantHistoryMessage = {
  readonly role: string;
  readonly parts: readonly { readonly type: string }[];
};

export function limitAssistantHistory<T extends AssistantHistoryMessage>(
  messages: readonly T[],
  maxMessages = MAX_PROVIDER_HISTORY_MESSAGES,
): T[] {
  if (!Number.isInteger(maxMessages) || maxMessages < 1) {
    throw new RangeError("maxMessages must be a positive integer.");
  }
  if (messages.length <= maxMessages) return [...messages];

  const userIndexes = messages.flatMap((message, index) =>
    message.role === "user" ? [index] : [],
  );
  let start = messages.length - maxMessages;
  const nextUserIndex = userIndexes.find((index) => index >= start);

  if (nextUserIndex !== undefined) {
    start = nextUserIndex;
  } else if (userIndexes.length > 0) {
    start = userIndexes[userIndexes.length - 1];
  } else {
    while (start < messages.length - 1 && messages[start].role === "tool") {
      start += 1;
    }
  }

  return messages.slice(start);
}
