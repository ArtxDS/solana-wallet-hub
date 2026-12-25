import { describe, expect, it } from "vitest";
import { buildSystemPrompt } from "@/services/assistant/anthropic/system-prompt";

describe("buildSystemPrompt", () => {
  it.each(["balance", "send", "network"] as const)(
    "always sets a hard limit on the answer length (%s)",
    (mode) => {
      const prompt = buildSystemPrompt({ mode });

      expect(prompt).toContain("1 a 3 frases curtas");
      expect(prompt).toContain("NUNCA passe de 120 palavras");
      expect(prompt).toContain("mesmo que o usuário peça detalhes");
    },
  );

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
