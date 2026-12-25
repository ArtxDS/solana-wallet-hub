"use client";

import type { HoloItem } from "@/features/dock/holo";
import { useEffect, useState } from "react";
import { CARD_SIDE_MAP, type CardId } from "./types";

type UseAssistantSceneStageOptions = {
  stageRef: React.RefObject<HTMLDivElement | null>;
  panelRef: React.RefObject<HTMLDivElement | null>;
  activeCardId: CardId | null;
  items: HoloItem[];
  lookAt?: (element: HTMLElement | null) => void;
};

export function useAssistantSceneStage({
  stageRef,
  panelRef,
  activeCardId,
  items,
  lookAt,
}: UseAssistantSceneStageOptions) {
  const [panelPosition, setPanelPosition] = useState<
    React.CSSProperties | undefined
  >(undefined);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    if (window.matchMedia("(max-width: 899px)").matches) return;

    if (activeCardId) {
      stage.setAttribute("data-has-active", "true");
    } else {
      stage.removeAttribute("data-has-active");
    }

    const holoStage = stage.querySelector(".holo-dock-stage");
    if (holoStage) {
      if (activeCardId) {
        holoStage.setAttribute("data-has-active", "true");
      } else {
        holoStage.removeAttribute("data-has-active");
      }
    }

    const holoItems = stage.querySelectorAll<HTMLElement>(".holo-item");
    const holoPaths = stage.querySelectorAll<SVGPathElement>(".holo-line");

    holoItems.forEach((el, idx) => {
      const itemId = items[idx]?.id;
      if (itemId === activeCardId) {
        el.setAttribute("data-active", "true");
        el.setAttribute("aria-pressed", "true");
      } else {
        el.removeAttribute("data-active");
        el.removeAttribute("aria-pressed");
      }
    });

    holoPaths.forEach((path, idx) => {
      const itemId = items[idx]?.id;
      if (itemId === activeCardId) {
        path.setAttribute("data-active", "true");
      } else {
        path.removeAttribute("data-active");
      }
    });

    if (!activeCardId) {
      lookAt?.(null);
      return () => setPanelPosition(undefined);
    }

    let gazeTarget: HTMLElement | null = null;
    const focusAssistant = (panel: HTMLElement | null) => {
      if (panel && panel !== gazeTarget) {
        gazeTarget = panel;
        lookAt?.(panel);
      }
    };

    const updatePanelPosition = () => {
      if (window.matchMedia("(max-width: 899px)").matches) return;
      const mascot = stage.querySelector<HTMLElement>(".holo-dock-center");
      const panel = panelRef.current;
      if (!mascot || !panel) return;
      focusAssistant(panel);

      const mascotRect = mascot.getBoundingClientRect();
      const panelRect = panel.getBoundingClientRect();
      const gap = 16;
      const panelHeight = panelRect.height;
      const headerBottom =
        document.querySelector<HTMLElement>(".app-header")?.getBoundingClientRect()
          .bottom ?? 0;
      const topSafeInset = Math.max(gap, headerBottom + gap);
      const minCenterY = panelHeight / 2 + topSafeInset;
      const maxCenterY = window.innerHeight - panelHeight / 2 - gap;
      const targetCenterY = mascotRect.top + mascotRect.height / 2 - 48;
      const centerY =
        maxCenterY < minCenterY
          ? window.innerHeight / 2
          : Math.min(maxCenterY, Math.max(minCenterY, targetCenterY));
      const panelViewportLeft =
        CARD_SIDE_MAP[activeCardId] === "right"
          ? mascotRect.right + gap
          : mascotRect.left - panelRect.width - gap;
      const left = Math.min(
        window.innerWidth - panelRect.width - gap,
        Math.max(gap, panelViewportLeft),
      );
      const nextPosition: React.CSSProperties = {
        left,
        right: "auto",
        top: centerY,
      };

      setPanelPosition((previous) => {
        if (
          previous &&
          Math.abs(Number(previous.left) - Number(nextPosition.left)) < 1 &&
          Math.abs(Number(previous.top) - Number(nextPosition.top)) < 1
        ) {
          return previous;
        }
        return nextPosition;
      });
    };

    updatePanelPosition();
    const mascot = stage.querySelector<HTMLElement>(".holo-dock-center");
    const resizeObserver =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(updatePanelPosition)
        : null;
    resizeObserver?.observe(stage);
    if (mascot) resizeObserver?.observe(mascot);
    let mutationObserver: MutationObserver | null = null;
    if (typeof MutationObserver !== "undefined") {
      mutationObserver = new MutationObserver(() => {
        updatePanelPosition();
        const panel = panelRef.current;
        if (panel) {
          focusAssistant(panel);
          resizeObserver?.observe(panel);
          mutationObserver?.disconnect();
        }
      });
    }
    mutationObserver?.observe(document.body, { childList: true, subtree: true });
    const panel = panelRef.current;
    if (panel) {
      focusAssistant(panel);
      resizeObserver?.observe(panel);
    }
    window.addEventListener("resize", updatePanelPosition);
    window.addEventListener("scroll", updatePanelPosition, true);

    return () => {
      mutationObserver?.disconnect();
      resizeObserver?.disconnect();
      window.removeEventListener("resize", updatePanelPosition);
      window.removeEventListener("scroll", updatePanelPosition, true);
      setPanelPosition(undefined);
    };
  }, [activeCardId, items, lookAt, panelRef, stageRef]);

  return { panelPosition };
}
