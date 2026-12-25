export function ndjsonEvent(event: Record<string, unknown>): string {
  return `${JSON.stringify(event)}\n`;
}

export function createNdjsonResponse(stream: ReadableStream<Uint8Array>, includeTransferEncoding = false): Response {
  const headers = new Headers({
    "Content-Type": "application/x-ndjson",
    "Cache-Control": "no-store",
    "X-Accel-Buffering": "no",
  });
  if (includeTransferEncoding) headers.set("Transfer-Encoding", "chunked");
  return new Response(stream, { headers });
}
