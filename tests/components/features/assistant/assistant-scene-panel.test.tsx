import { describe, expect, it, vi } from "vitest";
import { act } from "react";
import { MockTransport } from "@artxds/widget-kit/assistant/transport";
import { ToastProvider } from "@artxds/widget-kit";
import { QueryClientProvider } from "@tanstack/react-query";
import { AssistantScenePanel } from "@/features/assistant/AssistantScenePanel";
import { renderWithProviders } from "@tests/support/render";

vi.mock("@/services/assistant/streaming/assistantTransport", () => ({
  getTransport: () =>
    new MockTransport({
      script: () => [
        { type: "run-start", runId: "r" },
        { type: "run-end", runId: "r", status: "completed" },
      ],
    }),
}));

vi.mock("@/features/assistant/lib/useAssistantWalletAuth", () => ({
  useAssistantWalletAuth: () => null,
}));

vi.mock("@/features/assistant/WalletAssetsSummary", () => ({
  WalletAssetsSummary: () => <div data-testid="wallet-assets-summary" />,
}));

vi.mock("@/providers/SolanaProvider", () => ({
  useSolanaNetwork: () => ({
    network: "devnet",
    networkLabel: "Devnet",
    isMainnet: false,
    setNetwork: vi.fn(),
  }),
}));

vi.mock("@solana/wallet-adapter-react", () => ({
  useWallet: () => ({ wallets: [], select: vi.fn() }),
  useConnection: () => ({ connection: {} }),
}));

const ADDRESS = "11111111111111111111111111111111";

function renderPanel(network: string, isMainnet: boolean) {
  return (
    <ToastProvider>
      <AssistantScenePanel
        activeCardId="balance"
        address={ADDRESS}
        network={network}
        isMainnet={isMainnet}
        onClose={() => undefined}
      />
    </ToastProvider>
  );
}

describe("AssistantScenePanel", () => {
  it("keeps the panel mounted when the network changes", async () => {
    const rendered = renderWithProviders(renderPanel("devnet", false));

    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 50));
    });

    const panelBefore = document.body.querySelector(".assistant-scene-panel");
    expect(panelBefore).not.toBeNull();

    await act(async () => {
      rendered.root.render(
        <QueryClientProvider client={rendered.client}>
          {renderPanel("mainnet-beta", true)}
        </QueryClientProvider>,
      );
      await new Promise((resolve) => setTimeout(resolve, 50));
    });

    const panelAfter = document.body.querySelector(".assistant-scene-panel");

    expect(panelAfter).toBe(panelBefore);

    rendered.unmount();
    document.body.innerHTML = "";
  });
});
