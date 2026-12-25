"use client";

import { useEffect, useRef, type RefObject } from "react";

type WalletLanyardProps = {
  cardRef: RefObject<HTMLElement | null>;
  triggerRef?: RefObject<HTMLButtonElement | null>;
};

type RibbonColors = {
  start: string;
  end: string;
};

const CANVAS_HEIGHT = 372;
const END_Y = 268;
const HALF_WIDTH = 10.5;
const TIP_SPREAD = 6.4;

function readColor(
  styles: CSSStyleDeclaration,
  property: string,
  fallback: string,
) {
  return styles.getPropertyValue(property).trim() || fallback;
}

function drawRibbon(
  context: CanvasRenderingContext2D,
  anchorX: number,
  anchorY: number,
  endX: number,
  endY: number,
  colors: RibbonColors,
  withLogo: boolean,
) {
  const taper = (y: number) => 1 - Math.max(0, (y - 210) / (END_Y - 210)) * 0.5;

  context.beginPath();
  context.moveTo(anchorX - HALF_WIDTH, anchorY);
  context.quadraticCurveTo(
    anchorX - HALF_WIDTH,
    (anchorY + endY) / 2,
    endX - HALF_WIDTH * taper(endY),
    endY
  );
  context.lineTo(endX + HALF_WIDTH * taper(endY), endY);
  context.quadraticCurveTo(
    anchorX + HALF_WIDTH,
    (anchorY + endY) / 2,
    anchorX + HALF_WIDTH,
    anchorY
  );
  context.closePath();

  const gradient = context.createLinearGradient(0, anchorY, 0, endY);
  gradient.addColorStop(0, colors.start);
  gradient.addColorStop(1, colors.end);
  context.fillStyle = gradient;
  context.fill();

  if (withLogo) {
    const logoY = anchorY + (endY - anchorY) * 0.84;
    context.save();
    context.translate(endX, logoY);
    context.globalAlpha = 0.6;
    context.fillStyle = colors.start;
    for (let index = 0; index < 3; index += 1) {
      context.fillRect(-6, (index - 1) * 4.8, 12, 3);
    }
    context.restore();
  }
}

export function WalletLanyard({
  cardRef,
  triggerRef,
}: WalletLanyardProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const clipRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const clip = clipRef.current;
    const card = cardRef.current;
    const context = canvas?.getContext("2d");

    if (!canvas || !clip || !card || !context) return;

    const pass = canvas.closest<HTMLElement>(".wallet-pass");
    const styles = window.getComputedStyle(pass ?? canvas);
    const leftColors: RibbonColors = {
      start: readColor(styles, "--pass-ribbon-a", "#6a2fc4"),
      end: readColor(styles, "--pass-ribbon-a-end", "#4a1fa0"),
    };
    const rightColors: RibbonColors = {
      start: readColor(styles, "--pass-ribbon-b", "#008f6e"),
      end: readColor(styles, "--pass-ribbon-b-end", "#006b52"),
    };

    let width = 0;
    let dpr = 1;
    let animationFrame = 0;
    let running = false;
    let elapsed = 0;
    let lastTime = 0;
    let subtleOffset = 0;

    const resize = () => {
      const nextWidth = canvas.getBoundingClientRect().width;
      if (nextWidth <= 0) return;

      const nextDpr = Math.min(window.devicePixelRatio || 1, 2);
      if (nextWidth === width && nextDpr === dpr && canvas.width > 0) return;

      width = nextWidth;
      dpr = nextDpr;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(CANVAS_HEIGHT * dpr);
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const getTriggerPosition = () => {
      const trigger = triggerRef?.current;
      if (!trigger) return null;
      const passRect = pass?.getBoundingClientRect();
      const triggerRect = trigger.getBoundingClientRect();
      if (!passRect || !triggerRect) return null;

      return {
        x: triggerRect.left + triggerRect.width / 2 - passRect.left,
        y: triggerRect.top - passRect.top,
      };
    };

    const draw = (time: number) => {
      context.clearRect(0, 0, width, CANVAS_HEIGHT);

      const triggerPos = getTriggerPosition();
      if (!triggerPos) return;

      const centerX = triggerPos.x;
      const anchorY = triggerPos.y - 30;
      const spread = Math.max(36 * 1.6, width * 0.32);
      const leftAnchorX = centerX - spread / 2;
      const rightAnchorX = centerX + spread / 2;
      const leftEndX = centerX - TIP_SPREAD;
      const rightEndX = centerX + TIP_SPREAD;
      const endY = END_Y;

      subtleOffset = Math.sin(time * 0.0015) * 1.5;

      drawRibbon(context, leftAnchorX, anchorY + subtleOffset, leftEndX, endY, leftColors, true);
      drawRibbon(context, rightAnchorX, anchorY - subtleOffset, rightEndX, endY, rightColors, false);
    };

    const tick = (now: number) => {
      if (!running) return;

      const delta = Math.min(Math.max((now - lastTime) / 1000, 0), 0.05);
      lastTime = now;
      elapsed += delta;

      draw(elapsed);
      animationFrame = window.requestAnimationFrame(tick);
    };

    const start = () => {
      if (running || document.hidden) return;
      running = true;
      lastTime = performance.now();
      animationFrame = window.requestAnimationFrame(tick);
    };

    const stop = () => {
      running = false;
      if (animationFrame) {
        window.cancelAnimationFrame(animationFrame);
        animationFrame = 0;
      }
    };

    const handleVisibility = () => {
      if (document.hidden) stop();
      else start();
    };

    const canvasObserver = new ResizeObserver(resize);
    const cardObserver = new ResizeObserver(() => {});

    canvasObserver.observe(canvas);
    cardObserver.observe(card);
    document.addEventListener("visibilitychange", handleVisibility);

    resize();
    start();

    return () => {
      stop();
      canvasObserver.disconnect();
      cardObserver.disconnect();
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [cardRef, triggerRef]);

  return (
    <div className="wallet-pass-lanyard" aria-hidden="true">
      <canvas ref={canvasRef} className="wallet-pass-ribbons" />
      <span ref={clipRef} className="wallet-pass-clip" />
    </div>
  );
}