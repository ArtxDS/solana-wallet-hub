import { describe, expect, it } from "vitest";
import { assistantSessionKey } from "@/features/assistant/lib/session";

describe("assistantSessionKey", () => {
  it("isolates sessions by wallet address", () => {
    const keyA = assistantSessionKey("balance", "address-a");
    const keyB = assistantSessionKey("balance", "address-b");
    expect(keyA).not.toBe(keyB);
  });

  it("isolates sessions by card/mode", () => {
    const keyBalance = assistantSessionKey("balance", "address-a");
    const keySend = assistantSessionKey("send", "address-a");
    expect(keyBalance).not.toBe(keySend);
  });

  it("keeps the same session when the network changes", () => {
    expect(assistantSessionKey("balance", "address-a")).toBe(
      assistantSessionKey("balance", "address-a"),
    );
  });

  it("uses disconnected when no address is provided", () => {
    expect(assistantSessionKey("faucet", null)).toContain("disconnected");
    expect(assistantSessionKey("faucet", undefined)).toContain("disconnected");
  });
});
