import { act } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HoloDock, type HoloItem } from "@/features/dock/holo/HoloDock";
import { stubBrowserApis } from "@tests/support/browser";
import { renderComponent } from "@tests/support/render";

describe("HoloDock positioning", () => {
  let callbacks: FrameRequestCallback[];
  let sceneRenderCount: number;
  let unmount: () => void;
  let container: HTMLElement;

  beforeEach(() => {
    callbacks = [];
    sceneRenderCount = 0;

    vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
      callbacks.push(callback);
      return callbacks.length;
    });
    vi.stubGlobal("cancelAnimationFrame", vi.fn());

    stubBrowserApis();
  });

  afterEach(() => {
    unmount?.();
  });

  it("keeps card positions and the scene render count unchanged on pointer movement", () => {
    const items: HoloItem[] = ["balance", "send", "faucet"].map((id) => ({
      id,
      title: id,
      icon: <span />,
    }));

    function Scene() {
      sceneRenderCount += 1;
      return (
        <HoloDock items={items} ariaLabel="Quick actions">
          <div>mascot</div>
        </HoloDock>
      );
    }

    const rendered = renderComponent(<Scene />);
    container = rendered.container;
    unmount = rendered.unmount;

    const stage = container.querySelector<HTMLElement>(".holo-dock-stage");
    expect(stage).not.toBeNull();
    stage!.getBoundingClientRect = () =>
      ({
        x: 100,
        y: 100,
        left: 100,
        top: 100,
        right: 1100,
        bottom: 600,
        width: 1000,
        height: 500,
        toJSON: () => ({}),
      }) as DOMRect;

    for (const item of container.querySelectorAll<HTMLElement>(".holo-item")) {
      Object.defineProperty(item, "offsetWidth", { configurable: true, value: 120 });
      Object.defineProperty(item, "offsetHeight", { configurable: true, value: 64 });
    }

    const runFrame = () => {
      const callback = callbacks.shift();
      expect(callback).toBeDefined();
      act(() => callback?.(1000));
    };

    for (let frame = 0; frame < 80; frame += 1) runFrame();

    const before = Array.from(
      container.querySelectorAll<HTMLElement>(".holo-item"),
      (item) => item.style.transform,
    );
    const rendersBeforePointerMove = sceneRenderCount;
    const pointerMove = new Event("pointermove");
    Object.defineProperties(pointerMove, {
      clientX: { value: 1090 },
      clientY: { value: 590 },
    });

    act(() => window.dispatchEvent(pointerMove));
    runFrame();

    const after = Array.from(
      container.querySelectorAll<HTMLElement>(".holo-item"),
      (item) => item.style.transform,
    );
    expect(after).toEqual(before);
    expect(sceneRenderCount).toBe(rendersBeforePointerMove);
  });
});
