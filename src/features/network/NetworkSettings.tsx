"use client";

import { NetworkSwitcher } from "@/features/network/NetworkSwitcher";
import { Settings } from "lucide-react";
import { useEffect, useRef, useState } from "react";

type NetworkSettingsProps = {
  compact?: boolean;
  navItem?: boolean;
  placement?: "top" | "bottom";
};

function getSettingsButtonClassName(
  navItem: boolean,
  compact: boolean,
  isSettingsOpen: boolean,
): string {
  if (navItem) {
    return "h-auto min-h-0 w-auto rounded-xl p-0 text-muted/70 hover:bg-[var(--settings-nav-hover-bg)] hover:text-[color:var(--settings-hover-color)]";
  }

  if (compact) {
    const stateClassName = isSettingsOpen
      ? "bg-primary/12 text-secondary"
      : "bg-transparent text-muted/70 hover:bg-[var(--settings-nav-hover-bg)] hover:text-[color:var(--settings-hover-color)]";
    return `h-8 min-h-8 w-8 shrink-0 rounded-lg p-0 ${stateClassName}`;
  }

  const stateClassName = isSettingsOpen
    ? "border-primary/40 bg-primary/12 text-secondary"
    : "border-[color:var(--settings-btn-border)] bg-[var(--settings-btn-bg)] text-muted hover:border-[color:var(--settings-hover-border)] hover:bg-[var(--settings-hover-bg)] hover:text-[color:var(--settings-hover-color)]";
  return `h-12 w-12 rounded-xl border ${stateClassName}`;
}

export function NetworkSettings({
  compact = false,
  navItem = false,
  placement = "bottom",
}: NetworkSettingsProps) {
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const settingsRef = useRef<HTMLDivElement>(null);

  let settingsIconSize = 18;
  if (navItem) {
    settingsIconSize = 19;
  } else if (compact) {
    settingsIconSize = 15;
  }

  useEffect(() => {
    if (!isSettingsOpen) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (!settingsRef.current?.contains(event.target as Node)) {
        setIsSettingsOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsSettingsOpen(false);
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isSettingsOpen]);

  return (
    <div ref={settingsRef} className="relative shrink-0">
      <button
        type="button"
        aria-label="Abrir configurações"
        aria-expanded={isSettingsOpen}
        aria-controls="network-settings-menu"
        onClick={() => setIsSettingsOpen((open) => !open)}
        className={`flex items-center rounded-xl justify-center transition-[background-color,border-color,color,transform] duration-200 ${getSettingsButtonClassName(
          navItem,
          compact,
          isSettingsOpen,
        )} focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background`}
      >
        <Settings
          size={settingsIconSize}
          strokeWidth={2.25}
          className={`block shrink-0 transition-transform duration-300 ${isSettingsOpen ? "rotate-45" : ""}`}
        />
      </button>

      {isSettingsOpen ? (
        <div
          id="network-settings-menu"
          role="dialog"
          aria-label="Configurações da rede"
          className={`network-settings-menu absolute right-0 z-60 w-64 rounded-2xl border border-[color:var(--popover-border)] bg-popover p-3 shadow-[var(--settings-popover-shadow)] [backdrop-filter:var(--popover-backdrop)] ${
            placement === "top"
              ? "bottom-[calc(100%+0.7rem)]"
              : "top-[calc(100%+0.7rem)]"
          }`}
        >
          <NetworkSwitcher
            className="w-full gap-1"
            onSelect={() => setIsSettingsOpen(false)}
          />
        </div>
      ) : null}
    </div>
  );
}
