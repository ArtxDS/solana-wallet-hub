// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Keypair } from "@solana/web3.js";
import { normalizeAssistantContext, WalletContextError } from "@/services/assistant/security/wallet-context";
import { ContextSchema } from "@/services/assistant/schemas";
import {
  createWalletSession,
  getWalletSession,
} from "@/services/solana/wallet-auth-nonces";
import { createSignedWalletAuth } from "@tests/support/fixtures/assistant";

vi.mock("@/services/solana/wallet-auth-nonces", () => ({
  consumeWalletAuthNonce: vi.fn().mockResolvedValue(true),
  createWalletSession: vi.fn().mockResolvedValue("session-id"),
  getWalletSession: vi.fn().mockResolvedValue(null),
}));

const { address, payload: walletAuth } = createSignedWalletAuth();

function requestWithSession(): Request {
  return new Request("http://localhost:3000/api/assistant", {
    headers: { cookie: "swa_session=session-id" },
  });
}

describe("assistant wallet context", () => {
  beforeEach(() => {
    vi.mocked(createWalletSession).mockClear();
    vi.mocked(getWalletSession).mockResolvedValue(null);
  });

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

  it("ignores an authenticated identity supplied by the client", async () => {
    const spoofed = {
      address,
      network: "devnet" as const,
      authenticatedAddress: address,
      authenticatedNetwork: "devnet" as const,
      walletSessionId: "forged",
    };

    expect(ContextSchema.parse(spoofed)).toEqual({ address, network: "devnet" });

    const context = await normalizeAssistantContext(spoofed);
    expect(context.authenticatedAddress).toBeUndefined();
    expect(context.authenticatedNetwork).toBeUndefined();
    expect(context.walletSessionId).toBeUndefined();
  });

  it("reuses a session that matches the wallet and network", async () => {
    vi.mocked(getWalletSession).mockResolvedValue({ address, network: "devnet" });

    const context = await normalizeAssistantContext(
      { address, network: "devnet" },
      requestWithSession(),
    );

    expect(context.authenticatedAddress).toBe(address);
    expect(createWalletSession).not.toHaveBeenCalled();
  });

  it("keeps working without authorization after switching network", async () => {
    vi.mocked(getWalletSession).mockResolvedValue({ address, network: "devnet" });

    const context = await normalizeAssistantContext(
      { address, network: "mainnet-beta", isMainnet: true },
      requestWithSession(),
    );

    expect(context).toMatchObject({ address, network: "mainnet-beta", isMainnet: true });
    expect(context.authenticatedAddress).toBeUndefined();
  });

  it("keeps working without authorization after switching wallet", async () => {
    const other = Keypair.generate().publicKey.toBase58();
    vi.mocked(getWalletSession).mockResolvedValue({ address, network: "devnet" });

    const context = await normalizeAssistantContext(
      { address: other, network: "devnet" },
      requestWithSession(),
    );

    expect(context.address).toBe(other);
    expect(context.authenticatedAddress).toBeUndefined();
  });

  it("replaces a stale session when the new wallet signs", async () => {
    const next = createSignedWalletAuth();
    vi.mocked(getWalletSession).mockResolvedValue({ address, network: "devnet" });
    vi.mocked(createWalletSession).mockResolvedValueOnce("next-session");

    const context = await normalizeAssistantContext(
      { address: next.address, network: "devnet", walletAuth: next.payload },
      requestWithSession(),
    );

    expect(context.authenticatedAddress).toBe(next.address);
    expect(context.walletSessionId).toBe("next-session");
  });
});
