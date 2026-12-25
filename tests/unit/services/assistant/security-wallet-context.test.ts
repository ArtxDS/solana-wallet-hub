// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { Keypair } from "@solana/web3.js";
import { normalizeAssistantContext, WalletContextError } from "@/services/assistant/security/wallet-context";
import { createSignedWalletAuth } from "@tests/support/fixtures/assistant";

vi.mock("@/services/solana/wallet-auth-nonces", () => ({
  consumeWalletAuthNonce: vi.fn().mockResolvedValue(true),
  createWalletSession: vi.fn().mockResolvedValue("session-id"),
  getWalletSession: vi.fn().mockResolvedValue(null),
}));

const { address, payload: walletAuth } = createSignedWalletAuth();

describe("assistant wallet context", () => {
  it("allows validated public address reads without authorization", async () => {
    const context = await normalizeAssistantContext({ address, network: "devnet" });

    expect(context.address).toBe(address);
    expect(context.authenticatedAddress).toBeUndefined();
  });

  it("rejects invalid addresses", async () => {
    await expect(normalizeAssistantContext({ address: "not-a-key" })).rejects.toThrow(WalletContextError);
  });

  it("rejects inconsistent network context", async () => {
    await expect(
      normalizeAssistantContext({ network: "mainnet-beta", isMainnet: false }),
    ).rejects.toThrow("Contexto de rede inconsistente.");
  });

  it("attaches the verified wallet identity", async () => {
    const context = await normalizeAssistantContext({ address, network: "devnet", walletAuth });

    expect(context.address).toBe(address);
    expect(context.authenticatedAddress).toBe(address);
    expect(context.authenticatedNetwork).toBe("devnet");
  });

  it("rejects authorization that does not match the context address", async () => {
    const other = Keypair.generate().publicKey.toBase58();

    await expect(
      normalizeAssistantContext({ address: other, network: "devnet", walletAuth }),
    ).rejects.toThrow("Autorização da carteira não corresponde ao endereço.");
  });

  it("rejects authorization that does not match the context network", async () => {
    await expect(
      normalizeAssistantContext({ network: "mainnet-beta", walletAuth }),
    ).rejects.toThrow("Autorização da carteira não corresponde à rede.");
  });
});
