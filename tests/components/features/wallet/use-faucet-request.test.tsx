import { act } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useFaucetRequest } from "@/features/wallet/hooks/useFaucetRequest";
import { renderComponent } from "@tests/support/render";

const ADDRESS = "So11111111111111111111111111111111111111112";

const mocks = vi.hoisted(() => ({
  emit: vi.fn(),
  fetch: vi.fn(),
  refetch: vi.fn(),
  showToast: vi.fn(),
  signNow: vi.fn(),
}));

vi.mock("@solana/wallet-adapter-react", () => ({
  useWallet: () => ({ publicKey: { toBase58: () => ADDRESS } }),
}));
vi.mock("@artxds/widget-kit", () => ({
  useToast: () => ({ showToast: mocks.showToast }),
}));
vi.mock("@/features/mascot", () => ({ useMascot: () => ({ emit: mocks.emit }) }));
vi.mock("@/features/assistant", () => ({
  useAssistantWalletAuth: () => ({ signNow: mocks.signNow }),
}));
vi.mock("@/hooks/useSolanaBalance", () => ({
  useSolanaBalance: () => ({ refetch: mocks.refetch }),
}));

async function clickFaucet(notify: (message: string) => void) {
  function Probe() {
    const { requestAirdrop } = useFaucetRequest({
      notify,
      onWalletRequired: vi.fn(),
    });
    return <button type="button" onClick={() => void requestAirdrop()} />;
  }

  const { container, unmount } = renderComponent(<Probe />);
  await act(async () => container.querySelector("button")!.click());
  unmount();
}

function sentBodies() {
  return mocks.fetch.mock.calls.map(([, init]) => JSON.parse(init.body));
}

describe("useFaucetRequest", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal("fetch", mocks.fetch);
  });

  it("asks for a signature only when the server requires it", async () => {
    const walletAuth = { signature: "signed" };
    mocks.signNow.mockResolvedValue(walletAuth);
    mocks.fetch
      .mockResolvedValueOnce(Response.json({ error: "Assine" }, { status: 401 }))
      .mockResolvedValueOnce(Response.json({ signature: "sig", amount: 0.08 }));
    const notify = vi.fn();

    await clickFaucet(notify);

    expect(sentBodies()).toEqual([
      { address: ADDRESS },
      { address: ADDRESS, walletAuth },
    ]);
    expect(notify).toHaveBeenCalledWith(expect.stringContaining("Airdrop concluído"));

    mocks.fetch.mockResolvedValueOnce(Response.json({ signature: "sig", amount: 0.08 }));
    await clickFaucet(notify);
    expect(mocks.signNow).toHaveBeenCalledTimes(1);
  });

  it("asks for a new signature when the recent one was already spent", async () => {
    mocks.signNow
      .mockResolvedValueOnce({ signature: "spent" })
      .mockResolvedValueOnce({ signature: "new" });
    mocks.fetch
      .mockResolvedValueOnce(Response.json({ error: "Assine" }, { status: 401 }))
      .mockResolvedValueOnce(Response.json({ error: "Assine" }, { status: 401 }))
      .mockResolvedValueOnce(Response.json({ signature: "sig", amount: 0.08 }));

    await clickFaucet(vi.fn());

    expect(mocks.signNow.mock.calls).toEqual([[{ force: false }], [{ force: true }]]);
    expect(sentBodies().at(-1).walletAuth).toEqual({ signature: "new" });
  });

  it("stops when the user refuses to sign", async () => {
    mocks.signNow.mockResolvedValue(null);
    mocks.fetch.mockResolvedValueOnce(
      Response.json({ error: "Assine a mensagem" }, { status: 401 }),
    );
    const notify = vi.fn();

    await clickFaucet(notify);

    expect(mocks.fetch).toHaveBeenCalledTimes(1);
    expect(notify).toHaveBeenCalledWith("Falha no airdrop: Assine a mensagem");
  });
});
