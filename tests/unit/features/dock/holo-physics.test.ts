import { describe, expect, it } from "vitest";
import {
  createItemPhysicsStates,
  renderHoloFrame,
} from "@/features/dock/holo/holoPhysics";
import type { HoloItem } from "@/features/dock/holo/types";

const items = ["balance", "send", "faucet"].map((id) => ({
  id,
  title: id,
})) as HoloItem[];

function runFrames(hoverIndex: number) {
  const states = createItemPhysicsStates(items.length, "none");
  states.forEach((state) => {
    state.el = { style: {}, dataset: {} } as HTMLElement;
    state.w = 240;
    state.h = 64;
  });

  const positions: { x: number; y: number }[] = [];
  for (let frame = 0; frame < 400; frame++) {
    renderHoloFrame({
      states,
      items,
      paths: [],
      stageWidth: 1100,
      stageHeight: 600,
      deltaMs: 16,
      reduceMotion: false,
      hoverIndex,
      mascotWidth: 200,
      lineOpacity: 0.5,
    });
    positions.push({ x: states[1].px, y: states[1].py });
  }

  // Only after the entrance has settled.
  const settled = positions.slice(200);
  const ys = settled.map(({ y }) => y);
  return Math.max(...ys) - Math.min(...ys);
}

describe("renderHoloFrame", () => {
  it("keeps the cards floating while nobody points at them", () => {
    expect(runFrames(-1)).toBeGreaterThan(4);
  });

  it("holds the hovered card still so its arrow can be clicked", () => {
    expect(runFrames(1)).toBeLessThan(0.1);
  });
});
