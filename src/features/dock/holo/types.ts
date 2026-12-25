import type React from "react";

export interface HoloItem {
  id: string;
  title: string;
  subtitle?: string;
  icon: React.ReactNode;
  href?: string;
  onSelect?: () => void;
  onArrowClick?: () => void;
  disabled?: boolean;
  mood?: "happy" | "confused" | string;
  badge?: number | boolean;
  activeOffset?: "left-above-mascot";
  offsetY?: number;
}

export interface HoloDockHandle {
  replayEntrance(): void;
}

export interface HoloDockProps {
  items: HoloItem[];
  children: React.ReactNode;
  onHoverChange?: (
    info: { id: string; element: HTMLElement; mood: string } | null
  ) => void;
  ariaLabel: string;
  entrance?: "pop" | "none";
  className?: string;
}
