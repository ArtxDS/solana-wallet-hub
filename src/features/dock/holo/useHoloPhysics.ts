"use client";

import {
  createItemPhysicsStates,
  renderHoloFrame,
  type ItemPhysicsState,
} from "./holoPhysics";
import type { HoloItem } from "./types";
import { useCallback, useEffect, useRef } from "react";

type UseHoloPhysicsOptions = {
  items: HoloItem[];
  entrance: "pop" | "none";
  stageRef: React.RefObject<HTMLElement | null>;
  itemRefs: React.RefObject<(HTMLElement | null)[]>;
  pathRefs: React.RefObject<(SVGPathElement | null)[]>;
  hoverIndex: number;
};

export function useHoloPhysics({
  items,
  entrance,
  stageRef,
  itemRefs,
  pathRefs,
  hoverIndex,
}: UseHoloPhysicsOptions) {
  const physicsRef = useRef<ItemPhysicsState[]>([]);
  const mascotWidthRef = useRef(0);
  const hoverIndexRef = useRef(hoverIndex);

  useEffect(() => {
    hoverIndexRef.current = hoverIndex;
  }, [hoverIndex]);

  useEffect(() => {
    physicsRef.current = createItemPhysicsStates(items.length, entrance);
  }, [items.length, entrance]);

  const replayEntrance = useCallback(() => {
    physicsRef.current.forEach((t) => {
      t.to = 0;
    });
    window.setTimeout(() => {
      physicsRef.current.forEach((t, i) => {
        window.setTimeout(() => {
          t.to = 1;
        }, i * 150);
      });
    }, 550);
  }, []);

  useEffect(() => {
    if (entrance === "pop") {
      const timer = window.setTimeout(() => {
        physicsRef.current.forEach((t, i) => {
          window.setTimeout(() => {
            t.to = 1;
          }, i * 150);
        });
      }, 100);
      return () => window.clearTimeout(timer);
    }
  }, [entrance]);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const mascot = stage.querySelector<HTMLElement>(".holo-dock-center");

    const measure = () => {
      mascotWidthRef.current = mascot?.offsetWidth ?? 0;
      itemRefs.current.forEach((el, idx) => {
        const state = physicsRef.current[idx];
        if (el && state) {
          state.el = el;
          state.w = el.offsetWidth;
          state.h = el.offsetHeight;
        }
      });
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(stage);
    if (mascot) ro.observe(mascot);
    return () => ro.disconnect();
  }, [items, itemRefs, stageRef]);

  useEffect(() => {
    let rafId: number;
    let lineOp = 0;
    let lastTimestamp: number | null = null;
    const motionQuery = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    );
    let reduceMotion = motionQuery.matches;
    const handleMotionPreference = (event: MediaQueryListEvent) => {
      reduceMotion = event.matches;
    };
    motionQuery.addEventListener("change", handleMotionPreference);

    const frame = (timestamp: number) => {
      // Capped so the cards do not jump after the tab was in the background.
      const deltaMs = Math.min(timestamp - (lastTimestamp ?? timestamp), 50);
      lastTimestamp = timestamp;

      const stage = stageRef.current;
      if (!stage) {
        rafId = requestAnimationFrame(frame);
        return;
      }

      if (document.hidden) {
        rafId = requestAnimationFrame(frame);
        return;
      }

      const stageRect = stage.getBoundingClientRect();
      const W = stageRect.width;
      const H = stageRect.height;
      const narrow = W < 600;
      const effectiveHeight = narrow ? Math.min(H, 400) : H;
      if (W <= 0 || effectiveHeight <= 0) {
        rafId = requestAnimationFrame(frame);
        return;
      }

      lineOp += (0.5 - lineOp) * 0.08;

      renderHoloFrame({
        states: physicsRef.current,
        items,
        paths: pathRefs.current,
        stageWidth: W,
        stageHeight: effectiveHeight,
        deltaMs,
        reduceMotion,
        hoverIndex: hoverIndexRef.current,
        mascotWidth: mascotWidthRef.current,
        lineOpacity: lineOp,
      });

      if (stage.dataset.layoutReady !== "true") {
        stage.dataset.layoutReady = "true";
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(rafId);
      motionQuery.removeEventListener("change", handleMotionPreference);
    };
  }, [items, pathRefs, stageRef]);

  return { replayEntrance };
}
