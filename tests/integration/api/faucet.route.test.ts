// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { VALID_PUBLIC_KEY } from "@tests/support/fixtures/solana";
import { POST } from "@app/api/faucet/route";

const mocks = vi.hoisted(() => ({
  requestFaucetSol: vi.fn(),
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


function faucetRequest(body: unknown): Request {
  return new Request("http://localhost:3000/api/faucet", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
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
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("returns the signature and the amount on success", async () => {
    const response = await POST(faucetRequest({ address: VALID_PUBLIC_KEY }));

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

    const response = await POST(faucetRequest({ address: VALID_PUBLIC_KEY }));

    expect(response.status).toBe(429);
    await expect(response.json()).resolves.toEqual({
      error: "Você já solicitou SOL recentemente. Tente novamente em 8 horas.",
    });
  });

  it("returns 500 for unexpected failures", async () => {
    mocks.requestFaucetSol.mockRejectedValueOnce(new Error("boom"));

    const response = await POST(faucetRequest({ address: VALID_PUBLIC_KEY }));

    expect(response.status).toBe(500);
    await expect(response.json()).resolves.toEqual({
      error: "Não foi possível enviar SOL agora.",
    });
  });
});
