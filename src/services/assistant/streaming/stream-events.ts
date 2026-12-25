import { ndjsonEvent } from "./ndjson";

export type StreamEmitter = {
  enqueue: (event: Record<string, unknown>) => boolean;
  hasSentContent: () => boolean;
  isCancelled: () => boolean;
  cancel: () => void;
};

const CONTENT_EVENT_TYPES = new Set([
  "message-start",
  "text-delta",
  "tool-call",
  "tool-result",
]);

function isContentEvent(event: Record<string, unknown>): boolean {
  if (CONTENT_EVENT_TYPES.has(String(event.type))) return true;
  if (event.type !== "part-start") return false;

  return (event.part as { type?: string } | undefined)?.type !== "text";
}

export function createStreamEmitter(
  controller: ReadableStreamDefaultController<Uint8Array>,
  encoder: TextEncoder,
): StreamEmitter {
  let cancelled = false;
  let hasSentContent = false;

  const enqueue = (event: Record<string, unknown>): boolean => {
    if (cancelled) return false;

    try {
      controller.enqueue(encoder.encode(ndjsonEvent(event)));
      if (isContentEvent(event)) hasSentContent = true;
      return true;
    } catch {
      cancelled = true;
      return false;
    }
  };

  return {
    enqueue,
    hasSentContent: () => hasSentContent,
    isCancelled: () => cancelled,
    cancel: () => {
      cancelled = true;
    },
  };
}
