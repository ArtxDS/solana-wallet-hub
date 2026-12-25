import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, useRef } from "react";
import { AssistantSheetHandle } from "@/features/assistant/AssistantSheetHandle";
import { renderComponent } from "@tests/support/render";

function Harness() {
  const panelRef = useRef<HTMLDivElement | null>(null);

  return (
    <div ref={panelRef} data-testid="sheet-panel">
      <AssistantSheetHandle panelRef={panelRef} />
    </div>
  );
}

function setPanelHeight(panel: HTMLElement, height: number) {
  panel.getBoundingClientRect = () =>
    ({ height, width: 360, top: 0, left: 0 }) as DOMRect;
}

describe("AssistantSheetHandle", () => {
  beforeEach(() => {
    vi.stubGlobal("innerHeight", 800);
    vi.stubGlobal(
      "matchMedia",
      vi.fn().mockImplementation((query: string) => ({
        matches: query === "(max-width: 899px)",
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    );
  });

  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("toggles between half and full height when tapped on mobile", () => {
    const { container, unmount } = renderComponent(<Harness />);
    const panel = container.querySelector<HTMLElement>("[data-testid='sheet-panel']");
    const handle = container.querySelector<HTMLButtonElement>(
      ".assistant-sheet-handle",
    );
    expect(panel).not.toBeNull();
    expect(handle).not.toBeNull();

    setPanelHeight(panel!, 400);
    act(() => {
      handle!.dispatchEvent(
        new KeyboardEvent("keydown", { key: "Enter", bubbles: true }),
      );
    });
    expect(panel!.style.getPropertyValue("--assistant-sheet-height")).toBe(
      "800px",
    );

    setPanelHeight(panel!, 800);
    act(() => {
      handle!.dispatchEvent(
        new KeyboardEvent("keydown", { key: "Enter", bubbles: true }),
      );
    });
    expect(panel!.style.getPropertyValue("--assistant-sheet-height")).toBe(
      "600px",
    );

    unmount();
  });

  it("resizes in 10% steps with the keyboard", () => {
    const { container, unmount } = renderComponent(<Harness />);
    const panel = container.querySelector<HTMLElement>("[data-testid='sheet-panel']");
    const handle = container.querySelector<HTMLButtonElement>(
      ".assistant-sheet-handle",
    );

    setPanelHeight(panel!, 600);
    act(() => {
      handle!.dispatchEvent(
        new KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true }),
      );
    });
    expect(panel!.style.getPropertyValue("--assistant-sheet-height")).toBe(
      "680px",
    );

    act(() => {
      handle!.dispatchEvent(
        new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }),
      );
    });
    expect(panel!.style.getPropertyValue("--assistant-sheet-height")).toBe(
      "600px",
    );

    unmount();
  });
});
