import { beforeEach, describe, expect, it, vi } from "vitest";
import { act } from "react";
import { ToastProvider } from "@artxds/widget-kit";
import { SolanaProvider, useSolanaNetwork } from "@/providers/SolanaProvider";
import { WalletAdapterNetwork } from "@solana/wallet-adapter-base";
import { renderWithProviders } from "@tests/support/render";

const mocks = vi.hoisted(() => ({
  showToast: vi.fn(),
}));

vi.mock("@artxds/widget-kit", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@artxds/widget-kit")>();
  return {
    ...actual,
    useToast: () => ({ showToast: mocks.showToast }),
  };
});

function NetworkProbe() {
  const { network, setNetwork } = useSolanaNetwork();
  return (
    <button type="button" onClick={() => setNetwork(WalletAdapterNetwork.Mainnet)}>
      {network}
    </button>
  );
}

describe("SolanaProvider", () => {
  beforeEach(() => {
    window.localStorage.clear();
    mocks.showToast.mockClear();
  });

  it("notifies the user when the network changes", async () => {
    mocks.showToast.mockClear();
    const rendered = renderWithProviders(
      <ToastProvider>
        <SolanaProvider>
          <NetworkProbe />
        </SolanaProvider>
      </ToastProvider>,
    );

    const button = rendered.container.querySelector("button")!;

    await act(async () => {
      button.click();
    });

    expect(mocks.showToast).toHaveBeenCalledTimes(1);
    expect(mocks.showToast).toHaveBeenCalledWith(
      expect.objectContaining({
        variant: "success",
        title: "Rede alterada",
        description: expect.stringContaining("Mainnet"),
      }),
    );

    rendered.unmount();
  });

  it("does not notify when the network stays the same", async () => {
    mocks.showToast.mockClear();
    const rendered = renderWithProviders(
      <ToastProvider>
        <SolanaProvider>
          <NetworkProbe />
        </SolanaProvider>
      </ToastProvider>,
    );

    const button = rendered.container.querySelector("button")!;

    await act(async () => {
      button.click();
    });
    mocks.showToast.mockClear();

    await act(async () => {
      rendered.container.querySelector("button")!.click();
    });

    expect(mocks.showToast).not.toHaveBeenCalled();

    rendered.unmount();
  });
});
