import { describe, expect, it } from "vitest";
import { readCookie } from "@/utils/cookies";

function requestWithCookie(value: string | null): Request {
  return new Request("http://localhost:3000/api/assistant", {
    headers: value ? { cookie: value } : {},
  });
}

describe("readCookie", () => {
  it("returns the value of the requested cookie", () => {
    const request = requestWithCookie("swa_session=abc-123; other=1");
    expect(readCookie(request, "swa_session")).toBe("abc-123");
  });

  it("returns null when the cookie is absent", () => {
    const request = requestWithCookie("other=1");
    expect(readCookie(request, "swa_session")).toBeNull();
  });

  it("returns null when there is no cookie header", () => {
    expect(readCookie(requestWithCookie(null), "swa_session")).toBeNull();
  });

  it("keeps values that contain an equals sign", () => {
    const request = requestWithCookie("swa_session=a=b=c");
    expect(readCookie(request, "swa_session")).toBe("a=b=c");
  });
});
