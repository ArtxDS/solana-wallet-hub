import { ToastProvider } from "@artxds/widget-kit";
import { act } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { WalletIdentityPass } from "@/features/wallet/WalletIdentityPass";
import { WalletPassAsideContent } from "@/features/wallet/WalletPassAsideContent";
import { stubBrowserApis } from "@tests/support/browser";
import { renderWithProviders } from "@tests/support/render";

const ADDRESS = "So11111111111111111111111111111111111111112";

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
    isMainnet: false,
    setNetwork: vi.fn(),
  }),
}));

describe.each([
  ["desktop", WalletIdentityPass],
  ["mobile", WalletPassAsideContent],
])("wallet credential (%s)", (_layout, WalletPass) => {
  const onSend = vi.fn();
  const writeText = vi.fn();
  let container: HTMLElement;

  beforeEach(async () => {
    vi.clearAllMocks();
    writeText.mockResolvedValue(undefined);
    stubBrowserApis();
    vi.stubGlobal("navigator", { ...navigator, clipboard: { writeText } });
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) =>
        url.startsWith("/api/price/history")
          ? Response.json({
              points: [
                { time: 1, price: 100 },
                { time: 2, price: 90 },
              ],
            })
          : Response.json({ priceUsd: 90, change24h: 5 }),
      ),
    );

    const rendered = renderWithProviders(
      <ToastProvider>
        <WalletPass
          walletName="Phantom"
          address={ADDRESS}
          balance={1.5}
          balanceLoading={false}
          isDisconnecting={false}
          onSend={onSend}
          onDisconnect={vi.fn()}
        />
      </ToastProvider>,
    );
    container = rendered.container;
    await vi.waitFor(() =>
      act(async () => {
        if (!container.querySelector(".wallet-pass-sparkline-line")) {
          throw new Error("chart not ready");
        }
      }),
    );
    return () => rendered.unmount();
  });

  it("lets the user start a transfer", () => {
    const button = Array.from(container.querySelectorAll("button")).find(
      (item) => item.textContent?.trim() === "Enviar",
    );
    act(() => button?.click());

    expect(onSend).toHaveBeenCalledTimes(1);
  });

  it("shows the balance and the change measured on the chart", () => {
    expect(container.querySelector(".wallet-pass-balance-amount")?.textContent).toBe(
      "1,5",
    );
    expect(container.querySelector(".wallet-pass-change--down")?.textContent).toBe(
      "-10,0%",
    );
  });

  it("copies the full address", async () => {
    await act(async () =>
      container
        .querySelector<HTMLButtonElement>("[aria-label='Copiar endereço']")!
        .click(),
    );

    expect(writeText).toHaveBeenCalledExactlyOnceWith(ADDRESS);
    expect(
      container.querySelector("[aria-label='Endereço copiado']"),
    ).not.toBeNull();
  });
});
