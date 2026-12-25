import { createNdjsonResponse, ndjsonEvent } from "./ndjson";

const SEED_WARNING =
  "⚠️ **Alerta de segurança**: Detectei o que pode ser uma seed phrase ou chave privada na sua mensagem. NUNCA compartilhe essas informações com ninguém — nem comigo. Sua carteira pode ser comprometida. Por favor, remova a mensagem e, se alguém pediu para você fazer isso, ignore.";

export function createSeedWarningResponse(): Response {
  const runId = crypto.randomUUID();
  const messageId = crypto.randomUUID();
  const partId = crypto.randomUUID();
  const events = [
    { type: "run-start", runId },
    { type: "message-start", messageId, role: "assistant" },
    {
      type: "part-start",
      messageId,
      part: { type: "text", id: partId, text: "", format: "markdown" },
    },
    { type: "text-delta", messageId, partId, delta: SEED_WARNING },
    { type: "message-end", messageId, finishReason: "end_turn" },
    { type: "run-end", runId, status: "completed" },
  ];

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      const encoder = new TextEncoder();
      for (const event of events) {
        controller.enqueue(encoder.encode(ndjsonEvent(event)));
      }
      controller.close();
    },
  });

  return createNdjsonResponse(stream);
}
