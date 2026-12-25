import { describe, expect, it } from "vitest";
import { executeTool } from "@/services/assistant/tools/execute-tool";

describe("tool dispatcher validation", () => {
  it("rejects unknown tools", async () => {
    await expect(executeTool("unknown", {}, {})).rejects.toThrow("Unknown tool: unknown");
  });

  it.each([
    ["get_balance", { address: "not-a-key" }],
    ["get_recent_transactions", { address: "not-a-key", limit: 2.5 }],
    ["explain_transaction", { signature: "" }],
    ["get_network_status", { extra: true }],
    ["request_devnet_faucet", { address: "not-a-key" }],
    ["prepare_transfer", { to: "not-a-key", amountSol: Infinity }],
  ])("rejects invalid arguments for %s", async (name, input) => {
    await expect(executeTool(name, input, { address: "11111111111111111111111111111111" })).rejects.toThrow();
  });

  it("does not offer faucet execution on Mainnet", async () => {
    await expect(executeTool("request_devnet_faucet", { address: "11111111111111111111111111111111" }, { network: "mainnet-beta" })).rejects.toThrow("Faucet not available on Mainnet");
  });
});
