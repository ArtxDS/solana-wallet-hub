// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "@app/api/faucet/route";
import { createSignedWalletAuth } from "@tests/support/fixtures/assistant";

const mocks = vi.hoisted(() => ({
  requestFaucetSol: vi.fn(),
  consumeWalletAuthNonce: vi.fn(),
  createWalletSession: vi.fn(),
  getWalletSession: vi.fn(),
}));

vi.mock("@/services/solana/wallet-auth-nonces", () => ({
  consumeWalletAuthNonce: mocks.consumeWalletAuthNonce,
  createWalletSession: mocks.createWalletSession,
  getWalletSession: mocks.getWalletSession,
}));

vi.mock("@/services/solana/faucet-service", () => ({
  requestFaucetSol: mocks.requestFaucetSol,
  FaucetRequestError: class FaucetRequestError extends Error {
    constructor(
      message: string,
      public readonly code: string,
      public readonly status: number,
    ) {
      super(message);
    }
  },
}));


const { address, payload: walletAuth } = createSignedWalletAuth();

function faucetRequest(body: unknown, cookie = ""): Request {
  return new Request("http://localhost:3000/api/faucet", {
    method: "POST",
    headers: { "Content-Type": "application/json", cookie },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

describe("POST /api/faucet route", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.requestFaucetSol.mockResolvedValue({
      signature: "faucet-signature",
      amount: 0.08,
    });
    mocks.consumeWalletAuthNonce.mockResolvedValue(true);
    mocks.createWalletSession.mockResolvedValue("session-id");
    mocks.getWalletSession.mockResolvedValue(null);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("returns the signature and the amount on success", async () => {
    const response = await POST(faucetRequest({ address, walletAuth }));

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      signature: "faucet-signature",
      amount: 0.08,
    });
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(response.headers.get("X-Request-Id")).toBeTruthy();
  });

  it("returns 400 when the body is not valid JSON", async () => {
    const response = await POST(faucetRequest("{invalid"));

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual({
      error: "Informe um endereço Solana válido.",
    });
    expect(mocks.requestFaucetSol).not.toHaveBeenCalled();
  });

  it("returns 400 when the address is invalid", async () => {
    const response = await POST(faucetRequest({ address: "not-an-address" }));

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual({
      error: "Informe um endereço Solana válido.",
    });
    expect(mocks.requestFaucetSol).not.toHaveBeenCalled();
  });

  it("maps service errors to their status and message", async () => {
    const { FaucetRequestError } = await import(
      "@/services/solana/faucet-service"
    );
    mocks.requestFaucetSol.mockRejectedValueOnce(
      new FaucetRequestError(
        "Você já solicitou SOL recentemente. Tente novamente em 8 horas.",
        "COOLDOWN",
        429,
      ),
    );

    const response = await POST(faucetRequest({ address, walletAuth }));

    expect(response.status).toBe(429);
    await expect(response.json()).resolves.toEqual({
      error: "Você já solicitou SOL recentemente. Tente novamente em 8 horas.",
    });
  });

  it("returns 500 for unexpected failures", async () => {
    mocks.requestFaucetSol.mockRejectedValueOnce(new Error("boom"));

    const response = await POST(faucetRequest({ address, walletAuth }));

    expect(response.status).toBe(500);
    await expect(response.json()).resolves.toEqual({
      error: "Não foi possível enviar SOL agora.",
    });
  });

  it("refuses to pay without a signature from the wallet", async () => {
    const response = await POST(faucetRequest({ address }));

    expect(response.status).toBe(401);
    expect(mocks.requestFaucetSol).not.toHaveBeenCalled();
  });

  it("refuses a signature from another wallet, network or replay", async () => {
    const other = createSignedWalletAuth();
    const mainnet = createSignedWalletAuth({ network: "mainnet-beta" });
    const attempts = [
      { address, walletAuth: other.payload },
      { address: mainnet.address, walletAuth: mainnet.payload },
    ];
    for (const attempt of attempts) {
      expect((await POST(faucetRequest(attempt))).status).toBe(401);
    }

    mocks.consumeWalletAuthNonce.mockResolvedValue(false);
    expect((await POST(faucetRequest({ address, walletAuth }))).status).toBe(401);
    expect(mocks.requestFaucetSol).not.toHaveBeenCalled();
  });

  it("opens a session after signing and accepts it next time", async () => {
    const signed = await POST(faucetRequest({ address, walletAuth }));
    expect(signed.headers.get("Set-Cookie")).toContain("swa_session=session-id");

    mocks.getWalletSession.mockResolvedValue({ address, network: "devnet" });
    const response = await POST(
      faucetRequest({ address }, "swa_session=session-id"),
    );
    expect(response.status).toBe(200);
  });
});
