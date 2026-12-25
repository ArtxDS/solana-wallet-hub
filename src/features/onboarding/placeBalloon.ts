export type Box = { x: number; y: number; width: number; height: number };
export type Size = { width: number; height: number };
export type BalloonSide = "bottom" | "top" | "right" | "left";

export type BalloonPlacement = {
  x: number;
  y: number;
  side: BalloonSide;
  // Where the arrow goes along the edge that faces the target.
  arrow: number;
};

const GAP = 16;
const MARGIN = 12;
const ARROW_INSET = 24;

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(value, max));
}

export function placeBalloon(
  target: Box,
  balloon: Size,
  viewport: Size,
): BalloonPlacement {
  const free: Record<BalloonSide, number> = {
    bottom: viewport.height - (target.y + target.height) - balloon.height,
    top: target.y - balloon.height,
    right: viewport.width - (target.x + target.width) - balloon.width,
    left: target.x - balloon.width,
  };
  const order: BalloonSide[] = ["bottom", "top", "right", "left"];
  // When it fits nowhere, the roomier of above/below overlaps the target least.
  const side =
    order.find((candidate) => free[candidate] >= GAP + MARGIN) ??
    (free.bottom >= free.top ? "bottom" : "top");

  const centerX = target.x + target.width / 2;
  const centerY = target.y + target.height / 2;
  const maxX = viewport.width - balloon.width - MARGIN;
  const maxY = viewport.height - balloon.height - MARGIN;

  if (side === "bottom" || side === "top") {
    const x = clamp(centerX - balloon.width / 2, MARGIN, maxX);
    const y =
      side === "bottom"
        ? target.y + target.height + GAP
        : target.y - balloon.height - GAP;
    return {
      x,
      y: clamp(y, MARGIN, maxY),
      side,
      arrow: clamp(centerX - x, ARROW_INSET, balloon.width - ARROW_INSET),
    };
  }

  const y = clamp(centerY - balloon.height / 2, MARGIN, maxY);
  return {
    x:
      side === "right"
        ? target.x + target.width + GAP
        : target.x - balloon.width - GAP,
    y,
    side,
    arrow: clamp(centerY - y, ARROW_INSET, balloon.height - ARROW_INSET),
  };
}
