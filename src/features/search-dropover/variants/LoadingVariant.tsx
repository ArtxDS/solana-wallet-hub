"use client";

import { SkeletonBlock } from "../components/DropoverUI";

export function LoadingVariant({ onBack }: { onBack?: () => void } = {}) {
  return (
    <div className="sd-variant" aria-busy="true" aria-live="polite">
      {onBack ? (
        <button type="button" onClick={onBack} className="sd-back-button">
          ← Visão Geral
        </button>
      ) : null}
      <div className="sd-loading-status">
        <span className="sd-loading-dot" aria-hidden="true" />
        Consultando dados na rede…
      </div>

      <div className="sd-loading-header">
        <SkeletonBlock className="h-9 w-9" rounded="rounded-xl" />
        <span className="sd-loading-header-copy">
          <SkeletonBlock className="h-2.5 w-24" />
          <SkeletonBlock className="h-4 w-44" />
        </span>
      </div>

      <div className="sd-loading-hero">
        <SkeletonBlock className="h-2.5 w-20" />
        <SkeletonBlock className="h-9 w-40" />
        <SkeletonBlock className="h-3 w-24" />
      </div>

      <div className="sd-loading-section">
        <SkeletonBlock className="h-3 w-28" />
        {[0, 1, 2].map((row) => (
          <div key={row} className="sd-loading-row">
            <SkeletonBlock className="h-8 w-8" rounded="rounded-full" />
            <span className="sd-loading-row-copy">
              <SkeletonBlock className="h-3 w-36" />
              <SkeletonBlock className="h-2.5 w-24" />
            </span>
            <SkeletonBlock className="h-3 w-16" />
          </div>
        ))}
      </div>

      <div className="sd-loading-grid">
        {[0, 1].map((card) => (
          <div key={card} className="sd-loading-card">
            <SkeletonBlock className="h-2.5 w-20" />
            <SkeletonBlock className="h-5 w-28" />
            <SkeletonBlock className="h-2.5 w-16" />
          </div>
        ))}
      </div>
    </div>
  );
}
