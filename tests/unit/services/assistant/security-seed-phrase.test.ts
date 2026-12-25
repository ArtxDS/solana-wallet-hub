import { describe, expect, it } from "vitest";
import { Keypair } from "@solana/web3.js";
import bs58 from "bs58";
import { containsSeedPhrase } from "@/services/assistant/security/seed-phrase";
import { createSignedWalletAuth } from "@tests/support/fixtures/assistant";
import { SEED_PHRASE } from "@tests/support/fixtures/solana";

describe("containsSeedPhrase", () => {
  it("detects consecutive words and base58 secret keys", () => {
    expect(containsSeedPhrase(SEED_PHRASE)).toBe(true);
    expect(containsSeedPhrase(`key ${bs58.encode(Keypair.generate().secretKey)}`)).toBe(true);
    expect(containsSeedPhrase("please check my wallet balance")).toBe(false);
  });

  it("detects mnemonics with mixed case and non-space separators", () => {
    expect(
      containsSeedPhrase(
        "Abandon\nability able about above absent\nabsorb abstract absurd abuse access accident",
      ),
    ).toBe(true);
    expect(
      containsSeedPhrase(
        "abandon, ability, able, about, above, absent, absorb, abstract, absurd, abuse, access, accident",
      ),
    ).toBe(true);
  });

  it("detects common private key formats", () => {
    expect(containsSeedPhrase(`0x${"a".repeat(64)}`)).toBe(true);
    expect(
      containsSeedPhrase(
        `[${Array.from({ length: 64 }, (_, index) => index).join(", ")}]`,
      ),
    ).toBe(true);
    expect(
      containsSeedPhrase(
        "-----BEGIN PRIVATE KEY-----\nMIIBVwIBADANBgkqhkiG9w0BAQEFAASCAUEwggE9AgEAAkEA\n-----END PRIVATE KEY-----",
      ),
    ).toBe(true);
  });

  it("does not flag ordinary wallet questions", () => {
    expect(
      containsSeedPhrase(
        "please check my wallet balance and tell me whether everything looks correct",
      ),
    ).toBe(false);
    expect(
      containsSeedPhrase("qual é o saldo da minha carteira na rede devnet agora?"),
    ).toBe(false);
  });

  it("does not mistake transaction signatures for secret keys", () => {
    for (let index = 0; index < 20; index += 1) {
      const { signature } = createSignedWalletAuth();

      expect(containsSeedPhrase(`explique a transação ${signature}`)).toBe(false);
      expect(
        containsSeedPhrase(
          `Transferência concluída: 0.100000 SOL para 6mgu...yieA. Assinatura: ${signature}`,
        ),
      ).toBe(false);
    }
  });
});
