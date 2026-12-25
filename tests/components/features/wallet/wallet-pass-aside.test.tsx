import { ToastProvider } from "@artxds/widget-kit";
import { act } from "react";
import { describe, expect, it, vi } from "vitest";
import { WalletPassAsideContent } from "@/features/wallet/WalletPassAsideContent";
import { stubBrowserApis } from "@tests/support/browser";
import { renderWithProviders } from "@tests/support/render";

vi.mock("@solana/wallet-adapter-react", () => ({
  useConnection: () => ({
    connection: {
      getRecentPerformanceSamples: async () => [],
      getRecentPrioritizationFees: async () => [],
    },
  }),
}));

vi.mock("@/providers/SolanaProvider", () => ({
  useSolanaNetwork: () => ({
    network: "devnet",
    networkLabel: "Devnet",
    setNetwork: vi.fn(),
  }),
}));

describe("WalletPassAsideContent", () => {
  it("lets the user start a transfer", () => {
    stubBrowserApis();
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
    const onSend = vi.fn();
    const { container, unmount } = renderWithProviders(
      <ToastProvider>
        <WalletPassAsideContent
          walletName="Phantom"
          address="So11111111111111111111111111111111111111112"
          balance={1}
          balanceLoading={false}
          isDisconnecting={false}
          onSend={onSend}
          onDisconnect={vi.fn()}
        />
      </ToastProvider>,
    );

    const button = Array.from(container.querySelectorAll("button")).find(
      (item) => item.textContent?.trim() === "Enviar",
    );
    act(() => button?.click());

    expect(onSend).toHaveBeenCalledTimes(1);
    unmount();
  });
});
