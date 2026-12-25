import { describe, expect, it } from "vitest";
import { getRequestIp } from "@/utils/request-ip";

describe("getRequestIp", () => {
  it("uses the first forwarded IP value and falls back to real IP", () => {
    expect(
      getRequestIp(
        new Request("https://example.test", {
          headers: {
            "x-forwarded-for": "203.0.113.2, 10.0.0.1",
            "x-real-ip": "192.0.2.1",
          },
        }),
      ),
    ).toBe("203.0.113.2");
    expect(
      getRequestIp(
        new Request("https://example.test", {
          headers: { "x-real-ip": "192.0.2.1" },
        }),
      ),
    ).toBe("192.0.2.1");
  });

  it("falls back to unknown when no proxy header is present", () => {
    expect(getRequestIp(new Request("https://example.test"))).toBe("unknown");
  });
});
