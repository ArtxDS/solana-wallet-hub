"use client";

import { useEffect, type RefObject } from "react";
import { placeBalloon, type Box } from "./placeBalloon";
import { findTourTarget, isOnScreen } from "./tourSteps";

const PADDING = 8;
const EDGE = 4;
const FOLLOW_SPEED = 0.24;
// The cards float a few pixels. The balloon only follows real moves, so the text
// stays still while someone reads it.
const BALLOON_TOLERANCE = 20;

function readTarget(element: Element): Box {
  const rect = element.getBoundingClientRect();
  const x = Math.max(EDGE, rect.left - PADDING);
  const y = Math.max(EDGE, rect.top - PADDING);
  return {
    x,
    y,
    width: Math.min(window.innerWidth - EDGE, rect.right + PADDING) - x,
    height: Math.min(window.innerHeight - EDGE, rect.bottom + PADDING) - y,
  };
}

function readBox(element: HTMLElement): Box {
  const { x, y, width, height } = element.getBoundingClientRect();
  return { x, y, width, height };
}

function distance(a: Box, b: Box): number {
  return Math.max(
    Math.abs(a.x - b.x),
    Math.abs(a.y - b.y),
    Math.abs(a.width - b.width),
    Math.abs(a.height - b.height),
  );
}

// Keeps the lit area over the target and the balloon next to it. Writes styles
// directly: this runs on every frame and must not re-render React.
export function useSpotlight({
  target,
  holeRef,
  balloonRef,
}: {
  target: string | undefined;
  holeRef: RefObject<HTMLElement | null>;
  balloonRef: RefObject<HTMLElement | null>;
}) {
  useEffect(() => {
    let element = target ? findTourTarget(target) : null;
    const hole = holeRef.current;
    const balloon = balloonRef.current;
    if (!target || !element || !hole || !balloon) return;

    const { top, bottom } = element.getBoundingClientRect();
    if (top < 0 || bottom > window.innerHeight) {
      element.scrollIntoView({ block: "center" });
    }

    const jump =
      hole.dataset.ready !== "true" ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let current: Box | null = null;
    let placedFor: Box | null = null;
    let viewportKey = "";
    let frameId = 0;

    const frame = () => {
      frameId = requestAnimationFrame(frame);
      // Resizing the window can replace the target by another version of it.
      if (!element || !isOnScreen(element)) element = findTourTarget(target);
      if (!element) return;

      const goal = readTarget(element);
      const viewport = { width: window.innerWidth, height: window.innerHeight };
      const nextViewportKey = `${viewport.width}x${viewport.height}`;

      if (!current) {
        current = jump ? goal : readBox(hole);
      }
      const from: Box = current;
      const step = jump ? 1 : FOLLOW_SPEED;
      current = {
        x: from.x + (goal.x - from.x) * step,
        y: from.y + (goal.y - from.y) * step,
        width: from.width + (goal.width - from.width) * step,
        height: from.height + (goal.height - from.height) * step,
      };
      hole.style.transform = `translate(${current.x.toFixed(1)}px, ${current.y.toFixed(1)}px)`;
      hole.style.width = `${current.width.toFixed(1)}px`;
      hole.style.height = `${current.height.toFixed(1)}px`;
      hole.dataset.ready = "true";

      if (
        !placedFor ||
        nextViewportKey !== viewportKey ||
        distance(placedFor, goal) > BALLOON_TOLERANCE
      ) {
        placedFor = goal;
        viewportKey = nextViewportKey;
        const { x, y, side, arrow } = placeBalloon(
          goal,
          { width: balloon.offsetWidth, height: balloon.offsetHeight },
          viewport,
        );
        balloon.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
        balloon.style.setProperty("--tour-arrow", `${Math.round(arrow)}px`);
        balloon.dataset.side = side;
        balloon.dataset.ready = "true";
      }
    };

    frame();
    return () => cancelAnimationFrame(frameId);
  }, [balloonRef, holeRef, target]);
}
