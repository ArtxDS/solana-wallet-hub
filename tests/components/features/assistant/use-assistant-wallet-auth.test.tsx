import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act } from "react";
import { renderComponent } from "@tests/support/render";

const ADDRESS = "11111111111111111111111111111111";
const OTHER_ADDRESS = "So11111111111111111111111111111111111111112";

const mocks = vi.hoisted(() => ({
  signMessage: vi.fn(),
}));

vi.mock("@solana/wallet-adapter-react", () => ({
  useWallet: () => ({ signMessage: mocks.signMessage }),
}));

vi.mock("@artxds/widget-kit", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@artxds/widget-kit")>();
  return { ...actual, useToast: () => ({ showToast: vi.fn() }) };
});

type AuthHook =
  typeof import("@/features/assistant/lib/useAssistantWalletAuth")["useAssistantWalletAuth"];

let useAuth: AuthHook;

function AuthProbe({
  address,
  network,
}: {
  address: string;
  network: string;
}) {
  const { auth, signNow, isSigning } = useAuth(address, network);
  return (
    <div>
      <div data-testid="auth">{auth ? "signed" : "unsigned"}</div>
      <div data-testid="signing">{isSigning ? "signing" : "idle"}</div>
      <button data-testid="sign" onClick={() => void signNow()}>
        sign
      </button>
    </div>
  );
}

async function renderAuth(address: string, network: string) {
  const rendered = renderComponent(<AuthProbe address={address} network={network} />);

  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 10));
  });

  return rendered;
}

describe("useAssistantWalletAuth", () => {
  beforeEach(async () => {
    window.sessionStorage.clear();
    mocks.signMessage.mockReset();
    mocks.signMessage.mockResolvedValue(new Uint8Array(64));

    vi.resetModules();
    ({ useAssistantWalletAuth: useAuth } = await import(
      "@/features/assistant/lib/useAssistantWalletAuth"
    ));
  });

  afterEach(() => {
    window.sessionStorage.clear();
  });

  it("does not sign automatically on mount", async () => {
    const rendered = await renderAuth(ADDRESS, "devnet");

    expect(mocks.signMessage).toHaveBeenCalledTimes(0);
    expect(
      rendered.container.querySelector("[data-testid='auth']")?.textContent,
    ).toBe("unsigned");

    rendered.unmount();
  });

  it("signs when signNow is called", async () => {
    const rendered = await renderAuth(ADDRESS, "devnet");

    await act(async () => {
      rendered.container.querySelector<HTMLButtonElement>("[data-testid='sign']")?.click();
      await new Promise((resolve) => setTimeout(resolve, 10));
    });

    expect(mocks.signMessage).toHaveBeenCalledTimes(1);
    expect(
      rendered.container.querySelector("[data-testid='auth']")?.textContent,
    ).toBe("signed");

    rendered.unmount();
  });

  it("reuses the signature cached for the session after a reload", async () => {
    const first = await renderAuth(ADDRESS, "devnet");
    await act(async () => {
      first.container.querySelector<HTMLButtonElement>("[data-testid='sign']")?.click();
      await new Promise((resolve) => setTimeout(resolve, 10));
    });
    expect(mocks.signMessage).toHaveBeenCalledTimes(1);
    first.unmount();

    vi.resetModules();
    ({ useAssistantWalletAuth: useAuth } = await import(
      "@/features/assistant/lib/useAssistantWalletAuth"
    ));

    const second = await renderAuth(ADDRESS, "devnet");

    expect(mocks.signMessage).toHaveBeenCalledTimes(1);
    expect(
      second.container.querySelector("[data-testid='auth']")?.textContent,
    ).toBe("signed");

    second.unmount();
  });

  it("asks again when the connected wallet changes", async () => {
    const first = await renderAuth(ADDRESS, "devnet");
    await act(async () => {
      first.container.querySelector<HTMLButtonElement>("[data-testid='sign']")?.click();
      await new Promise((resolve) => setTimeout(resolve, 10));
    });
    expect(mocks.signMessage).toHaveBeenCalledTimes(1);
    first.unmount();

    const second = await renderAuth(OTHER_ADDRESS, "devnet");
    await act(async () => {
      second.container.querySelector<HTMLButtonElement>("[data-testid='sign']")?.click();
      await new Promise((resolve) => setTimeout(resolve, 10));
    });

    expect(mocks.signMessage).toHaveBeenCalledTimes(2);
    second.unmount();
  });

  it("signs once per network and reuses the signature when switching back", async () => {
    const first = await renderAuth(ADDRESS, "devnet");
    await act(async () => {
      first.container.querySelector<HTMLButtonElement>("[data-testid='sign']")?.click();
      await new Promise((resolve) => setTimeout(resolve, 10));
    });
    expect(mocks.signMessage).toHaveBeenCalledTimes(1);
    first.unmount();

    const mainnet = await renderAuth(ADDRESS, "mainnet-beta");
    await act(async () => {
      mainnet.container.querySelector<HTMLButtonElement>("[data-testid='sign']")?.click();
      await new Promise((resolve) => setTimeout(resolve, 10));
    });
    expect(mocks.signMessage).toHaveBeenCalledTimes(2);
    mainnet.unmount();

    const backToDevnet = await renderAuth(ADDRESS, "devnet");

    expect(mocks.signMessage).toHaveBeenCalledTimes(2);
    expect(
      backToDevnet.container.querySelector("[data-testid='auth']")?.textContent,
    ).toBe("signed");

    backToDevnet.unmount();
  });
});
