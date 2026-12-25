"use client";

import { useEffect, useState } from "react";
import {
  findTourTarget,
  getVisibleTourSteps,
  type TourStep,
} from "./tourSteps";

const LAST_CARD = '[data-tour="faucet"]';
const MAX_WAIT_MS = 1500;

// When the guide starts from another page, the cards are still arriving. The
// list is read once the last one is there.
export function useTourSteps(): TourStep[] | null {
  const [steps, setSteps] = useState<TourStep[] | null>(null);

  useEffect(() => {
    const startedAt = performance.now();
    let frameId = 0;

    const check = () => {
      const waited = performance.now() - startedAt;
      if (findTourTarget(LAST_CARD) || waited > MAX_WAIT_MS) {
        setSteps(getVisibleTourSteps());
        return;
      }
      frameId = requestAnimationFrame(check);
    };

    frameId = requestAnimationFrame(check);
    return () => cancelAnimationFrame(frameId);
  }, []);

  return steps;
}
