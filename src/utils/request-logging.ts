export type RequestLogger = {
  requestId: string;
  startedAt: number;
  finish(
    response: Response,
    status: number,
    extra?: Record<string, unknown>,
  ): Response;
};

export function createRequestLogger(
  event: string,
  requestId: string = crypto.randomUUID(),
): RequestLogger {
  const startedAt = Date.now();

  return {
    requestId,
    startedAt,
    finish(response, status, extra) {
      response.headers.set("X-Request-Id", requestId);
      console.info(
        JSON.stringify({
          event,
          requestId,
          status,
          durationMs: Date.now() - startedAt,
          ...extra,
        }),
      );
      return response;
    },
  };
}
