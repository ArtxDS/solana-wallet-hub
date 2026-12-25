import { describe, expect, it, vi } from "vitest";
import { createRequestLogger } from "@/utils/request-logging";

describe("createRequestLogger", () => {
  it("sets the request id header and logs the request", () => {
    const info = vi.spyOn(console, "info").mockImplementation(() => undefined);
    const logger = createRequestLogger("faucet.request", "request-1");

    const response = new Response("{}", { status: 200 });
    const finished = logger.finish(response, 200, { code: "OK" });

    expect(finished).toBe(response);
    expect(response.headers.get("X-Request-Id")).toBe("request-1");

    const log = JSON.parse(info.mock.calls[0]?.[0] as string);
    expect(log.event).toBe("faucet.request");
    expect(log.requestId).toBe("request-1");
    expect(log.status).toBe(200);
    expect(log.code).toBe("OK");
    expect(typeof log.durationMs).toBe("number");

    info.mockRestore();
  });

  it("generates a request id when none is provided", () => {
    const info = vi.spyOn(console, "info").mockImplementation(() => undefined);
    const logger = createRequestLogger("assistant.request");

    expect(logger.requestId).toMatch(/^[0-9a-f-]{36}$/);

    logger.finish(new Response("{}"), 200);
    info.mockRestore();
  });
});
