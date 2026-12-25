import { describe, expect, it } from "vitest";
import { buildSystemPrompt } from "@/services/assistant/anthropic/system-prompt";

describe("buildSystemPrompt", () => {
  it("builds network-specific prompt guidance", () => {
    expect(
      buildSystemPrompt({ network: "mainnet-beta", mode: "network" }),
    ).toContain("Mainnet usa SOL real");
    expect(buildSystemPrompt({ network: "devnet", mode: "network" })).toContain(
      "Pode oferecer request_devnet_faucet",
    );
    expect(buildSystemPrompt({ mode: "send" })).toContain("prepare_transfer");
    expect(buildSystemPrompt({ mode: "send" })).toContain(
      "DESTINATÁRIO da transferência",
    );
    expect(buildSystemPrompt({ mode: "send" })).toContain(
      "Não chame get_balance ou get_recent_transactions só porque recebeu um endereço",
    );
  });
});
