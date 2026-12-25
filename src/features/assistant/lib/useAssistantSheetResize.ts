"use client";

import { useCallback, useRef } from "react";

const MOBILE_SHEET_QUERY = "(max-width: 899px)";
const MIN_HEIGHT_RATIO = 0.75;
const TAP_SLOP_PX = 6;

type DragState = {
  pointerId: number;
  startY: number;
  startHeight: number;
  moved: boolean;
};

type UseAssistantSheetResizeOptions = {
  panelRef?: React.RefObject<HTMLDivElement | null>;
};

function getViewportHeight() {
  return window.visualViewport?.height ?? window.innerHeight;
}

function isMobileSheet() {
  return (
    typeof window !== "undefined" &&
    window.matchMedia(MOBILE_SHEET_QUERY).matches
  );
}

export function useAssistantSheetResize({
  panelRef,
}: UseAssistantSheetResizeOptions) {
  const dragRef = useRef<DragState | null>(null);

  const applyHeight = useCallback(
    (height: number) => {
      const panel = panelRef?.current;
      if (!panel) return;
      const viewport = getViewportHeight();
      const clamped = Math.min(
        viewport,
        Math.max(viewport * MIN_HEIGHT_RATIO, height),
      );
      panel.style.setProperty(
        "--assistant-sheet-height",
        `${Math.round(clamped)}px`,
      );
    },
    [panelRef],
  );

  const setDragging = useCallback(
    (dragging: boolean) => {
      const panel = panelRef?.current;
      if (!panel) return;
      if (dragging) {
        panel.setAttribute("data-resizing", "true");
      } else {
        panel.removeAttribute("data-resizing");
      }
    },
    [panelRef],
  );

  const handlePointerDown = useCallback(
    (event: React.PointerEvent<HTMLButtonElement>) => {
      if (!isMobileSheet()) return;
      if (event.pointerType === "mouse" && event.button !== 0) return;
      const panel = panelRef?.current;
      if (!panel) return;

      dragRef.current = {
        pointerId: event.pointerId,
        startY: event.clientY,
        startHeight: panel.getBoundingClientRect().height,
        moved: false,
      };
      setDragging(true);
      event.currentTarget.setPointerCapture?.(event.pointerId);
    },
    [panelRef, setDragging],
  );

  const handlePointerMove = useCallback(
    (event: React.PointerEvent<HTMLButtonElement>) => {
      const drag = dragRef.current;
      if (!drag || drag.pointerId !== event.pointerId) return;
      const delta = drag.startY - event.clientY;
      if (Math.abs(delta) > TAP_SLOP_PX) drag.moved = true;
      if (!drag.moved) return;
      event.preventDefault();
      applyHeight(drag.startHeight + delta);
    },
    [applyHeight],
  );

  const finishDrag = useCallback(
    (event: React.PointerEvent<HTMLButtonElement>, allowToggle: boolean) => {
      const drag = dragRef.current;
      if (!drag || drag.pointerId !== event.pointerId) return;
      dragRef.current = null;
      setDragging(false);
      if (event.currentTarget.hasPointerCapture?.(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
      if (!allowToggle || drag.moved) return;

      const panel = panelRef?.current;
      if (!panel) return;
      const viewport = getViewportHeight();
      const current = panel.getBoundingClientRect().height;
      applyHeight(
        current >= viewport * 0.9 ? viewport * MIN_HEIGHT_RATIO : viewport,
      );
    },
    [applyHeight, panelRef, setDragging],
  );

  const handlePointerUp = useCallback(
    (event: React.PointerEvent<HTMLButtonElement>) => finishDrag(event, true),
    [finishDrag],
  );

  const handlePointerCancel = useCallback(
    (event: React.PointerEvent<HTMLButtonElement>) => finishDrag(event, false),
    [finishDrag],
  );

  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLButtonElement>) => {
      if (!isMobileSheet()) return;
      const panel = panelRef?.current;
      if (!panel) return;
      const viewport = getViewportHeight();
      const current = panel.getBoundingClientRect().height;

      if (event.key === "ArrowUp" || event.key === "ArrowDown") {
        event.preventDefault();
        const step = viewport * 0.1;
        applyHeight(current + (event.key === "ArrowUp" ? step : -step));
      } else if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        applyHeight(
          current >= viewport * 0.9 ? viewport * MIN_HEIGHT_RATIO : viewport,
        );
      }
    },
    [applyHeight, panelRef],
  );

  return {
    onPointerDown: handlePointerDown,
    onPointerMove: handlePointerMove,
    onPointerUp: handlePointerUp,
    onPointerCancel: handlePointerCancel,
    onKeyDown: handleKeyDown,
  };
}
