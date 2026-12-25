"use client";

import { Button } from "@/components/ui/button";
import { playClick } from "@/utils/click-sound";
import { useEffect, useRef, useState } from "react";
import { useSpotlight } from "./useSpotlight";
import { useTourSteps } from "./useTourSteps";

type GuidedTourProps = {
  isMainnet: boolean;
  needsWallet: boolean;
  onComplete: () => void;
  onSkip: () => void;
};

export function GuidedTour({
  isMainnet,
  needsWallet,
  onComplete,
  onSkip,
}: GuidedTourProps) {
  const steps = useTourSteps();
  const [index, setIndex] = useState(0);
  const holeRef = useRef<HTMLDivElement>(null);
  const balloonRef = useRef<HTMLDivElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);

  const lastIndex = steps ? steps.length - 1 : 0;
  const step = steps?.[index];
  const isLast = index === lastIndex;

  useSpotlight({ target: step?.target, holeRef, balloonRef });

  useEffect(() => {
    if (steps?.length === 0) onComplete();
  }, [onComplete, steps]);

  useEffect(() => {
    nextRef.current?.focus({ preventScroll: true });
  }, [step]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const opensSearch =
        (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k";

      if (event.key === "Escape") onSkip();
      else if (event.key === "ArrowLeft") setIndex((i) => Math.max(0, i - 1));
      else if (event.key === "ArrowRight") {
        setIndex((i) => Math.min(lastIndex, i + 1));
      } else if (!opensSearch) return;

      // The page behind has its own shortcuts, which must not fire here.
      event.preventDefault();
      event.stopImmediatePropagation();
    };

    window.addEventListener("keydown", handleKeyDown, true);
    return () => window.removeEventListener("keydown", handleKeyDown, true);
  }, [lastIndex, onSkip]);

  if (!steps || !step) return <div className="tour" data-loading="true" />;

  return (
    <div
      className="tour"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tour-title"
      aria-describedby="tour-text"
    >
      <div ref={holeRef} className="tour-hole" aria-hidden="true" />

      <div ref={balloonRef} className="tour-balloon">
        <div key={index} className="tour-balloon-content" aria-live="polite">
          <p className="text-xs font-medium text-secondary">
            {index + 1} de {steps.length}
          </p>
          <h2
            id="tour-title"
            className="mt-1 text-lg font-semibold tracking-tight text-strong"
          >
            {step.title}
          </h2>
          <div
            id="tour-text"
            className="mt-1.5 text-pretty text-sm leading-6 text-[#c3bdd4]"
          >
            {(isMainnet && step.mainnetText) ||
              (needsWallet && step.noWalletText) ||
              step.text}
            {step.terms ? (
              <dl className="mt-3 grid gap-3">
                {step.terms.map(({ name, text }) => (
                  <div key={name}>
                    <dt className="text-[15px] font-semibold text-strong">
                      {name}
                    </dt>
                    <dd>{text}</dd>
                  </div>
                ))}
              </dl>
            ) : null}
          </div>
        </div>

        <div
          className="mt-4 flex items-center justify-between gap-2"
          onClickCapture={(event) => {
            if ((event.target as Element).closest("button")) playClick();
          }}
        >
          {isLast ? (
            <span />
          ) : (
            <Button variant="ghost" className="-ml-3 px-3" onClick={onSkip}>
              Pular guia
            </Button>
          )}
          <div className="flex gap-2">
            {index > 0 ? (
              <Button variant="secondary" onClick={() => setIndex(index - 1)}>
                Voltar
              </Button>
            ) : null}
            <Button
              ref={nextRef}
              onClick={isLast ? onComplete : () => setIndex(index + 1)}
            >
              {isLast ? "Concluir" : "Próximo"}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
