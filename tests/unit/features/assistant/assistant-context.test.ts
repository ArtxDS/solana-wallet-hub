import { describe, expect, it } from "vitest";
import { buildAssistantContext } from "@/features/assistant/lib/assistantContext";

describe("buildAssistantContext", () => {
  it("marks send mode with transfer intent", () => {
    const context = buildAssistantContext("wallet", "devnet", "send", false, null);
    expect(context.mode).toBe("send");
    expect(context.intent).toBe("transfer");
  });

  it("does not add transfer intent outside send mode", () => {
    const context = buildAssistantContext("wallet", "devnet", "balance", false, null);
    expect(context.intent).toBeUndefined();
  });

  it("preserves wallet authentication when provided", () => {
    const walletAuth = {
      address: "wallet",
      network: "devnet" as const,
      message: "message",
      signature: "signature",
      issuedAt: 1,
      nonce: "nonce",
    };
    const context = buildAssistantContext("wallet", "devnet", "send", false, walletAuth);
    expect(context.walletAuth).toEqual(walletAuth);
  });
});
