// @vitest-environment node
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { POST } from "@app/api/assistant/route";

describe("POST /api/assistant route", () => {
  const originalEnv = process.env;

  function configureAnthropic() {
    delete process.env.OPENROUTER_API_KEY;
    delete process.env.OPENROUTER_MODEL;
    process.env.ANTHROPIC_API_KEY = "test-key";
    process.env.ASSISTANT_MODEL = "claude-sonnet-4-5-20250929";
  }

  beforeEach(() => {
    process.env = { ...originalEnv };
  });

  afterEach(() => {
    process.env = originalEnv;
    vi.restoreAllMocks();
  });

  it("returns 503 if no provider credentials are set", async () => {
    delete process.env.OPENROUTER_API_KEY;
    delete process.env.ANTHROPIC_API_KEY;

    const request = new Request("http://localhost:3000/api/assistant", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        protocolVersion: "1",
        messages: [
          {
            id: "msg-1",
            role: "user",
            parts: [{ type: "text", id: "p-1", text: "Olá" }],
          },
        ],
      }),
    });

    const response = await POST(request);
    expect(response.status).toBe(503);
    const data = await response.json();
    expect(data.error).toBe("Assistente não disponível.");
  });

  it("returns 400 if request body has invalid protocolVersion or messages", async () => {
    configureAnthropic();

    const request = new Request("http://localhost:3000/api/assistant", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        invalidField: 123,
      }),
    });

    const response = await POST(request);
    expect(response.status).toBe(400);
  });

  it("detects potential seed phrase and returns safety alert without calling LLM", async () => {
    configureAnthropic();

    const seedPhrase = "abandon ability able about above absent absorb abstract absurd abuse access accident";

    const request = new Request("http://localhost:3000/api/assistant", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        protocolVersion: "1",
        messages: [
          {
            id: "msg-1",
            role: "user",
            parts: [{ type: "text", id: "p-1", text: `Minha chave é: ${seedPhrase}` }],
          },
        ],
      }),
    });

    const response = await POST(request);
    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toBe("application/x-ndjson");

    const reader = response.body?.getReader();
    expect(reader).toBeDefined();

    const decoder = new TextDecoder();
    let accumulated = "";
    while (true) {
      const { done, value } = await reader!.read();
      if (done) break;
      accumulated += decoder.decode(value);
    }

    expect(accumulated).toContain("Alerta de segurança");
    expect(accumulated).toContain("seed phrase ou chave privada");
  });

  it("rejects an invalid wallet context before calling the provider", async () => {
    configureAnthropic();

    const request = new Request("http://localhost:3000/api/assistant", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        protocolVersion: "1",
        messages: [
          {
            id: "msg-1",
            role: "user",
            parts: [{ type: "text", id: "p-1", text: "Olá" }],
          },
        ],
        context: { address: "not-a-key", network: "devnet" },
      }),
    });

    const response = await POST(request);
    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual({ error: "Endereço da carteira inválido." });
  });

  it("rejects inconsistent wallet network context before calling the provider", async () => {
    configureAnthropic();

    const request = new Request("http://localhost:3000/api/assistant", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        protocolVersion: "1",
        messages: [
          {
            id: "msg-1",
            role: "user",
            parts: [{ type: "text", id: "p-1", text: "Olá" }],
          },
        ],
        context: { network: "mainnet-beta", isMainnet: false },
      }),
    });

    const response = await POST(request);
    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual({ error: "Contexto de rede inconsistente." });
  });
});

