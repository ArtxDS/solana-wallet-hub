import { describe, expect, it, vi } from "vitest";
import { Keypair } from "@solana/web3.js";
import {
  WALLET_AUTH_FUTURE_TOLERANCE_MS,
  WALLET_AUTH_MAX_AGE_MS,
} from "@/lib/solana/wallet-auth";
import { verifyWalletAuth } from "@/services/assistant/security/wallet-auth";
import { createSignedWalletAuth } from "@tests/support/fixtures/assistant";

vi.mock("@/services/solana/wallet-auth-nonces", () => ({
  consumeWalletAuthNonce: vi.fn().mockResolvedValue(true),
}));

const { address, message, issuedAt, payload: signedPayload } =
  createSignedWalletAuth({ issuedAt: 1_700_000_000_000 });

function payload(overrides: Record<string, unknown> = {}) {
  return { ...signedPayload, ...overrides };
}

describe("wallet authorization", () => {
  it("accepts a valid signed challenge", async () => {
    await expect(verifyWalletAuth(payload(), issuedAt + 1_000)).resolves.toEqual({
      address,
      network: "devnet",
    });
  });

  it("rejects a tampered message", async () => {
    await expect(verifyWalletAuth(payload({ message: `${message}\nExtra: true` }), issuedAt)).resolves.toBeNull();
  });

  it("rejects a signature from a different address", async () => {
    const other = Keypair.generate().publicKey.toBase58();
    await expect(verifyWalletAuth(payload({ address: other }), issuedAt)).resolves.toBeNull();
  });

  it("rejects stale and excessive future challenges", async () => {
    await expect(verifyWalletAuth(payload(), issuedAt + WALLET_AUTH_MAX_AGE_MS + 1)).resolves.toBeNull();
    await expect(verifyWalletAuth(payload(), issuedAt - WALLET_AUTH_FUTURE_TOLERANCE_MS - 1)).resolves.toBeNull();
  });

  it("rejects malformed signatures", async () => {
    await expect(verifyWalletAuth(payload({ signature: "not-a-signature" }), issuedAt)).resolves.toBeNull();
  });

  it("rejects replayed nonces", async () => {
    const { consumeWalletAuthNonce } = await import("@/services/solana/wallet-auth-nonces");
    vi.mocked(consumeWalletAuthNonce).mockResolvedValueOnce(false);
    await expect(verifyWalletAuth(payload(), issuedAt)).resolves.toBeNull();
  });
});
