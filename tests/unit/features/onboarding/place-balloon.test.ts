import { describe, expect, it } from "vitest";
import { placeBalloon } from "@/features/onboarding/placeBalloon";

const DESKTOP = { width: 1440, height: 900 };
const PHONE = { width: 390, height: 844 };
const BALLOON = { width: 360, height: 200 };

describe("placeBalloon", () => {
  it("goes below the target and points at its center", () => {
    const placement = placeBalloon(
      { x: 600, y: 100, width: 200, height: 60 },
      BALLOON,
      DESKTOP,
    );

    expect(placement).toEqual({ x: 520, y: 176, side: "bottom", arrow: 180 });
  });

  it("goes above a target at the bottom of the screen", () => {
    const placement = placeBalloon(
      { x: 40, y: 830, width: 160, height: 50 },
      BALLOON,
      DESKTOP,
    );

    expect(placement.side).toBe("top");
    expect(placement.y).toBe(830 - 200 - 16);
  });

  it("goes beside a target as tall as the screen", () => {
    const target = { x: 40, y: 20, width: 300, height: 860 };

    expect(placeBalloon(target, BALLOON, DESKTOP).side).toBe("right");
    expect(placeBalloon({ ...target, x: 1100 }, BALLOON, DESKTOP).side).toBe(
      "left",
    );
  });

  it("stays inside a phone screen with the arrow over the target", () => {
    const placement = placeBalloon(
      { x: 300, y: 60, width: 80, height: 40 },
      BALLOON,
      PHONE,
    );

    expect(placement.x).toBe(390 - 360 - 12);
    expect(placement.x + placement.arrow).toBeGreaterThan(300);
  });

  it("stays on screen when it fits on no side", () => {
    const placement = placeBalloon(
      { x: 10, y: 100, width: 370, height: 640 },
      BALLOON,
      PHONE,
    );

    expect(placement.y).toBeGreaterThanOrEqual(12);
    expect(placement.y + BALLOON.height).toBeLessThanOrEqual(844 - 12);
  });
});
