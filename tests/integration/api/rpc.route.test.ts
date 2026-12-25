// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "@app/api/rpc/[network]/route";
import { isolateEnv } from "@tests/support/env";

const fetchMock = vi.fn();

function rpcCall(method: string) {
  return { jsonrpc: "2.0", id: 1, method, params: [] };
}

function send(body: unknown, { network = "devnet", ip = "203.0.113.60" } = {}) {
  return POST(
    new Request(`http://localhost:3000/api/rpc/${network}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-real-ip": ip },
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
    { params: Promise.resolve({ network }) },
  );
}

describe("POST /api/rpc/[network] route", () => {
  isolateEnv();

  beforeEach(() => {
    process.env.SOLANA_RPC_URL = "https://mainnet.example/?api-key=secret";
    process.env.SOLANA_DEVNET_RPC_URL = "https://devnet.example/?api-key=secret";
    fetchMock.mockReset();
    fetchMock.mockImplementation(async () =>
      Response.json({ jsonrpc: "2.0", id: 1, result: 42 }),
    );
    vi.stubGlobal("fetch", fetchMock);
  });

  it("forwards single and batched calls to the right network", async () => {
    const response = await send(rpcCall("getBalance"));
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({ result: 42 });
    expect(fetchMock.mock.calls[0][0]).toContain("devnet.example");

    const batch = [rpcCall("getTransaction"), rpcCall("getTransaction")];
    expect((await send(batch, { network: "mainnet-beta" })).status).toBe(200);
    expect(fetchMock.mock.calls[1][0]).toContain("mainnet.example");
    expect(JSON.parse(fetchMock.mock.calls[1][1].body)).toHaveLength(2);
  });

  it("rejects unknown networks, methods and malformed bodies", async () => {
    expect((await send(rpcCall("getBalance"), { network: "other" })).status).toBe(404);
    for (const body of [
      rpcCall("getProgramAccounts"),
      [rpcCall("getBalance"), rpcCall("requestAirdrop")],
      Array.from({ length: 26 }, () => rpcCall("getBalance")),
      "{invalid",
      { ...rpcCall("getBalance"), params: ["x".repeat(70_000)] },
    ]) {
      expect((await send(body)).status).toBe(400);
    }
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("never exposes the provider key when the upstream fails", async () => {
    fetchMock.mockRejectedValueOnce(
      new Error("fetch failed: https://devnet.example/?api-key=secret"),
    );
    const failed = await send(rpcCall("getBalance"));
    expect(failed.status).toBe(502);
    expect(await failed.text()).not.toContain("secret");

    fetchMock.mockResolvedValueOnce(new Response("bad key secret", { status: 401 }));
    const denied = await send(rpcCall("getBalance"));
    expect(denied.status).toBe(502);
    expect(await denied.text()).not.toContain("secret");
  });

  it("counts every call of a batch against the visitor limit", async () => {
    const batch = Array.from({ length: 25 }, () => rpcCall("getTransaction"));
    const ip = "203.0.113.61";
    for (let index = 0; index < 12; index += 1) {
      expect((await send(batch, { ip })).status).toBe(200);
    }
    expect((await send(rpcCall("getBalance"), { ip })).status).toBe(429);
  });
});
