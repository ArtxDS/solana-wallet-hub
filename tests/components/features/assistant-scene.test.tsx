import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { act } from "react";
import { AssistantScene } from "@/features/assistant/AssistantScene";
import {
  AssistantLauncherProvider,
  useAssistantLauncher,
} from "@/features/assistant/lib/assistantLauncher";
import type { HoloItem } from "@/features/dock/holo";
import { stubBrowserApis } from "@tests/support/browser";
import { renderComponent } from "@tests/support/render";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => "/",
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock("@/features/assistant/AssistantScenePanel", () => ({
  AssistantScenePanel: ({
    activeCardId,
    onClose,
  }: {
    activeCardId: string;
    onClose: () => void;
  }) => (
    <div data-testid="assistant-panel" data-active-card={activeCardId}>
      <button onClick={onClose} data-testid="panel-close-btn">
        Close
      </button>
    </div>
  ),
}));

describe("AssistantScene", () => {
  let unmount: () => void;
  let container: HTMLElement;

  beforeEach(() => {
    stubBrowserApis();
    const rendered = renderComponent(<div />);
    container = rendered.container;
    unmount = rendered.unmount;
  });

  afterEach(() => {
    unmount();
  });

  const createMockItems = (onArrowClickSpy = vi.fn()): HoloItem[] => [
    {
      id: "balance",
      title: "Saldo SOL",
      subtitle: "0 SOL",
      icon: <span>icon</span>,
      onSelect: onArrowClickSpy,
    },
    {
      id: "send",
      title: "Enviar SOL",
      subtitle: "Transfira",
      icon: <span>icon</span>,
      onSelect: vi.fn(),
    },
    {
      id: "faucet",
      title: "Rede & Faucet",
      subtitle: "Devnet",
      icon: <span>icon</span>,
      onSelect: vi.fn(),
    },
  ];

  const renderScene = (items: HoloItem[]) => {
    act(() => {
      unmount();
      const rendered = renderComponent(
        <AssistantScene
          items={items}
          ariaLabel="Ações rápidas"
          address="mock-address"
          network="devnet"
          isMainnet={false}
        >
          <div data-testid="mascot">Robot</div>
        </AssistantScene>,
      );
      container = rendered.container;
      unmount = rendered.unmount;
    });
  };

  it("renders the stage and cards", () => {
    const items = createMockItems();
    renderScene(items);

    expect(container.querySelector(".assistant-scene-root")).not.toBeNull();
    const buttons = container.querySelectorAll(".holo-item");
    expect(buttons.length).toBe(3);
  });

  it("clicking a card activates it and opens the assistant panel", () => {
    const items = createMockItems();
    renderScene(items);

    const buttons = container.querySelectorAll<HTMLButtonElement>(".holo-item");
    const faucetCard = buttons[2];

    act(() => {
      faucetCard.click();
    });

    const panel = container.querySelector("[data-testid='assistant-panel']");
    expect(panel).not.toBeNull();
    expect(panel?.getAttribute("data-active-card")).toBe("faucet");

    expect(faucetCard.getAttribute("data-active")).toBe("true");
  });

  it("clicking the active card again closes the assistant panel", async () => {
    const items = createMockItems();
    renderScene(items);

    const buttons = container.querySelectorAll<HTMLButtonElement>(".holo-item");
    const balanceCard = buttons[0];

    act(() => {
      balanceCard.click();
    });
    expect(container.querySelector("[data-testid='assistant-panel']")).not.toBeNull();

    await act(async () => {
      balanceCard.click();
      await new Promise((resolve) => setTimeout(resolve, 300));
    });
    expect(container.querySelector("[data-testid='assistant-panel']")).toBeNull();
  });

  it("pressing Escape closes the assistant panel", async () => {
    const items = createMockItems();
    renderScene(items);

    const buttons = container.querySelectorAll<HTMLButtonElement>(".holo-item");
    act(() => {
      buttons[0].click();
    });
    expect(container.querySelector("[data-testid='assistant-panel']")).not.toBeNull();

    await act(async () => {
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
      await new Promise((resolve) => setTimeout(resolve, 300));
    });

    expect(container.querySelector("[data-testid='assistant-panel']")).toBeNull();
  });

  it("releases the highlighted card when the assistant panel closes", async () => {
    const items = createMockItems();
    renderScene(items);

    const buttons = container.querySelectorAll<HTMLButtonElement>(".holo-item");
    const faucetCard = buttons[2];

    act(() => {
      faucetCard.click();
    });

    expect(faucetCard.getAttribute("data-active")).toBe("true");
    expect(faucetCard.getAttribute("aria-pressed")).toBe("true");

    await act(async () => {
      faucetCard.click();
      await new Promise((resolve) => setTimeout(resolve, 300));
    });

    expect(container.querySelector("[data-testid='assistant-panel']")).toBeNull();
    expect(faucetCard.getAttribute("data-active")).toBeNull();
    expect(faucetCard.getAttribute("aria-pressed")).toBeNull();
    expect(
      container.querySelector(".holo-dock-stage")?.getAttribute("data-has-active"),
    ).toBeNull();
  });

  it("opens a card requested through the assistant launcher", () => {
    const items = createMockItems();

    function Harness() {
      const { openAssistant } = useAssistantLauncher();

      return (
        <>
          <button
            type="button"
            data-testid="launch-send"
            onClick={() => openAssistant("send")}
          >
            Enviar
          </button>
          <AssistantScene
            items={items}
            ariaLabel="Ações rápidas"
            address="mock-address"
            network="devnet"
            isMainnet={false}
          >
            <div data-testid="mascot">Robot</div>
          </AssistantScene>
        </>
      );
    }

    act(() => {
      unmount();
      const rendered = renderComponent(
        <AssistantLauncherProvider>
          <Harness />
        </AssistantLauncherProvider>,
      );
      container = rendered.container;
      unmount = rendered.unmount;
    });

    act(() => {
      container.querySelector<HTMLButtonElement>("[data-testid='launch-send']")?.click();
    });

    const panel = container.querySelector("[data-testid='assistant-panel']");
    expect(panel).not.toBeNull();
    expect(panel?.getAttribute("data-active-card")).toBe("send");
  });

  it("clicking the arrow triggers the original card action without opening chat", () => {
    const arrowSpy = vi.fn();
    const items = createMockItems(arrowSpy);
    renderScene(items);

    const arrow = container.querySelector<HTMLElement>(".holo-arrow");
    expect(arrow).not.toBeNull();

    act(() => {
      arrow?.click();
    });

    expect(arrowSpy).toHaveBeenCalledTimes(1);
    expect(container.querySelector("[data-testid='assistant-panel']")).toBeNull();
  });
});
