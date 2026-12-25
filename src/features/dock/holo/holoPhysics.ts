import { computeHoloLayout } from "./holoLayout";
import type { HoloItem } from "./types";

// Small on purpose: growing from the center pushes the arrow away from the pointer.
const HOVER_SCALE = 0.03;

export interface ItemPhysicsState {
  el: HTMLElement | null;
  w: number;
  h: number;
  x: number;
  y: number;
  s: number;
  op: number;
  ry: number;
  rz: number;
  o: number;
  to: number;
  hov: number;
  // Drives the idle floating. Stops while the pointer is over the card.
  floatMs: number;
  px: number;
  py: number;
  activeOffsetX: number;
  activeOffsetY: number;
}

export function createItemPhysicsStates(
  count: number,
  entrance: "pop" | "none",
): ItemPhysicsState[] {
  return Array.from({ length: count }, () => ({
    el: null,
    w: 0,
    h: 0,
    x: 0,
    y: 0,
    s: 1,
    op: 1,
    ry: 0,
    rz: 0,
    o: entrance === "pop" ? 0 : 1,
    to: 1,
    hov: 0,
    floatMs: 0,
    px: 0,
    py: 0,
    activeOffsetX: 0,
    activeOffsetY: 0,
  }));
}

export type HoloFrameParams = {
  states: ItemPhysicsState[];
  items: HoloItem[];
  paths: (SVGPathElement | null)[];
  stageWidth: number;
  stageHeight: number;
  deltaMs: number;
  reduceMotion: boolean;
  hoverIndex: number;
  mascotWidth: number;
  lineOpacity: number;
};

export function renderHoloFrame({
  states,
  items,
  paths,
  stageWidth,
  stageHeight,
  deltaMs,
  reduceMotion,
  hoverIndex,
  mascotWidth,
  lineOpacity,
}: HoloFrameParams): number {
  const narrow = stageWidth < 600;
  const cx = stageWidth / 2;
  const cy = stageHeight * 0.52;
  const count = items.length;

  const maxPx = stageWidth;
  const maxPy = stageHeight;

  states.forEach((t, i) => {
    const el = t.el;
    const path = paths[i];
    if (!el) return;

    const g = computeHoloLayout(i, count, stageWidth, stageHeight, narrow);
    const k = 0.14;

    const targetY = g.y + (items[i]?.offsetY ?? 0);
    t.x += (g.x - t.x) * k;
    t.y += (targetY - t.y) * k;
    t.s += (g.s - t.s) * k;
    t.op += (g.op - t.op) * k;
    t.ry += (g.ry - t.ry) * k;
    t.rz += (g.rz - t.rz) * k;
    t.o += (t.to - t.o) * 0.09;
    t.hov += ((hoverIndex === i ? 1 : 0) - t.hov) * 0.18;
    if (hoverIndex !== i) t.floatMs += deltaMs;

    const isActive = el.dataset.active === "true";
    const hasSpecialFocusOffset = items[i]?.activeOffset === "left-above-mascot";
    let targetActiveOffsetX = 0;
    if (isActive) {
      targetActiveOffsetX = hasSpecialFocusOffset
        ? -(mascotWidth / 2 + t.w / 2 + 16)
        : Math.sign(g.x) * Math.min(Math.abs(g.x) * 0.18, 72);
    }

    let targetActiveOffsetY = 0;
    if (isActive) {
      targetActiveOffsetY = hasSpecialFocusOffset ? -8 : -12;
    }
    t.activeOffsetX += (targetActiveOffsetX - t.activeOffsetX) * 0.14;
    t.activeOffsetY += (targetActiveOffsetY - t.activeOffsetY) * 0.14;

    const floatX = reduceMotion ? 0 : Math.sin(t.floatMs * 0.0009 + i * 1.7) * 5;
    const floatY = reduceMotion ? 0 : Math.sin(t.floatMs * 0.0012 + i * 2.3) * 7;
    t.px = cx + t.x * t.o + t.activeOffsetX + floatX;
    t.py = cy + t.y * t.o + t.activeOffsetY + floatY;

    const halfW = t.w / 2;
    const halfH = t.h / 2;
    t.px = Math.max(halfW, Math.min(maxPx - halfW, t.px));
    t.py = Math.max(halfH, Math.min(maxPy - halfH, t.py));

    const s = t.s * (0.4 + 0.6 * t.o) * (1 + HOVER_SCALE * t.hov);

    el.style.transform = `translate3d(${(t.px - t.w / 2).toFixed(1)}px, ${(t.py - t.h / 2).toFixed(1)}px, 0) perspective(800px) rotateY(${t.ry.toFixed(1)}deg) rotateZ(${t.rz.toFixed(1)}deg) scale(${s.toFixed(3)})`;
    el.style.opacity = (t.op * t.o).toFixed(3);
    el.style.zIndex = t.hov > 0.5 ? "12" : "10";
    el.style.pointerEvents = t.o < 0.6 ? "none" : "auto";

    if (path) {
      const x1 = cx;
      const y1 = cy - 10;
      const ctrlX = (x1 + t.px) / 2;
      const ctrlY = (y1 + t.py) / 2 - 26;

      path.setAttribute(
        "d",
        `M ${x1.toFixed(1)} ${y1.toFixed(1)} Q ${ctrlX.toFixed(1)} ${ctrlY.toFixed(1)} ${t.px.toFixed(1)} ${t.py.toFixed(1)}`,
      );

      const isItemHot = hoverIndex === i;
      const strokeOp = lineOpacity * t.o * (isItemHot ? 1.25 : 0.6);
      path.style.strokeOpacity = strokeOp.toFixed(3);

      if (isItemHot) {
        path.classList.add("hot");
      } else {
        path.classList.remove("hot");
      }
    }
  });

  return lineOpacity;
}
