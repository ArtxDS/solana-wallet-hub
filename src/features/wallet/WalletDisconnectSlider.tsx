"use client";

import { ChevronsRight, LogOut } from "lucide-react";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
} from "react";

type WalletDisconnectSliderProps = {
  onDisconnect: () => Promise<void> | void;
  disabled?: boolean;
};

const HANDLE_SIZE = 46;
const HANDLE_INSET = 4;
const ARMED_THRESHOLD = 0.82;
const KEYBOARD_STEP = 0.15;

export function WalletDisconnectSlider({
  onDisconnect,
  disabled = false,
}: WalletDisconnectSliderProps) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const progressRef = useRef(0);
  const [progress, setProgress] = useState(0);
  const [travel, setTravel] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [completing, setCompleting] = useState(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useLayoutEffect(() => {
    const track = trackRef.current;
    if (!track) return;

    const measure = () => {
      setTravel(Math.max(0, track.clientWidth - HANDLE_SIZE - HANDLE_INSET * 2));
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(track);

    return () => observer.disconnect();
  }, []);

  const updateProgress = useCallback((next: number) => {
    const clamped = Math.min(1, Math.max(0, next));
    progressRef.current = clamped;
    setProgress(clamped);
  }, []);

  const setProgressFromPointer = useCallback(
    (clientX: number) => {
      const track = trackRef.current;
      if (!track) return;

      const rect = track.getBoundingClientRect();
      const pointerTravel = rect.width - HANDLE_SIZE - HANDLE_INSET * 2;
      if (pointerTravel <= 0) return;

      updateProgress(
        (clientX - rect.left - HANDLE_INSET - HANDLE_SIZE / 2) / pointerTravel,
      );
    },
    [updateProgress],
  );

  const complete = useCallback(async () => {
    if (completing || disabled) return;

    setCompleting(true);
    setDragging(false);
    updateProgress(1);

    try {
      await onDisconnect();
    } finally {
      if (mountedRef.current) {
        setCompleting(false);
        updateProgress(0);
      }
    }
  }, [completing, disabled, onDisconnect, updateProgress]);

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (disabled || completing) return;

    event.preventDefault();
    pointerIdRef.current = event.pointerId;
    event.currentTarget.setPointerCapture(event.pointerId);
    setDragging(true);
    setProgressFromPointer(event.clientX);
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!dragging || pointerIdRef.current !== event.pointerId) return;
    setProgressFromPointer(event.clientX);
  };

  const finishPointerGesture = (event: PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== event.pointerId) return;

    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    pointerIdRef.current = null;
    setDragging(false);

    if (progressRef.current >= ARMED_THRESHOLD) {
      void complete();
    } else {
      updateProgress(0);
    }
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (disabled || completing) return;

    if (event.key === "ArrowRight" || event.key === "ArrowUp") {
      event.preventDefault();
      updateProgress(progressRef.current + KEYBOARD_STEP);
      return;
    }

    if (event.key === "ArrowLeft" || event.key === "ArrowDown") {
      event.preventDefault();
      updateProgress(progressRef.current - KEYBOARD_STEP);
      return;
    }

    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      void complete();
    }
  };

  const armed = progress >= ARMED_THRESHOLD;

  let label = "Deslize para desconectar";
  if (completing) {
    label = "Desconectando...";
  } else if (armed) {
    label = "Solte para desconectar";
  }

  return (
    <div
      ref={trackRef}
      className="wallet-pass-disconnect"
      data-dragging={dragging ? "true" : "false"}
      data-completing={completing ? "true" : "false"}
      data-armed={armed ? "true" : "false"}
    >
      <span
        className="wallet-pass-disconnect-fill"
        style={{
          width: `${progress * 100}%`,
          "--disconnect-progress": progress,
        } as React.CSSProperties}
        aria-hidden="true"
      />
      <span className="wallet-pass-disconnect-dots" aria-hidden="true" />
      <span className="wallet-pass-disconnect-label" aria-live="polite">
        {label}
      </span>
      <ChevronsRight
        size={17}
        strokeWidth={2.4}
        className="wallet-pass-disconnect-tail"
        aria-hidden="true"
      />
      <div
        role="slider"
        tabIndex={disabled || completing ? -1 : 0}
        aria-label="Deslize para desconectar a carteira"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(progress * 100)}
        aria-valuetext={label}
        aria-disabled={disabled || completing}
        className="wallet-pass-disconnect-handle"
        style={
          {
            "--pass-handle-offset": `${progress * travel}px`,
          } as CSSProperties
        }
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishPointerGesture}
        onPointerCancel={finishPointerGesture}
        onKeyDown={handleKeyDown}
      >
        <LogOut size={18} strokeWidth={2.1} aria-hidden="true" />
      </div>
    </div>
  );
}
