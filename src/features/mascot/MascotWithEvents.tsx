"use client";

import { useRef, useEffect } from "react";
import { usePathname } from "next/navigation";
import { Mascot as PackageMascot } from "@artxds/widget-kit";
import { mascotOptions } from "./options";
import { registerMascotInstance } from "./registry";
import { useMascotWalletEvents } from "./useMascotWalletEvents";

type MascotWithEventsProps = {
  size?: "inline" | "fixed";
  className?: string;
};

export function MascotWithEvents({ size = "fixed", className }: MascotWithEventsProps) {
  useMascotWalletEvents();
  const pathname = usePathname();
  const unregisterRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    return () => {
      unregisterRef.current?.();
      unregisterRef.current = null;
    };
  }, []);

  const hasFeaturedMascot =
    pathname === "/" || pathname === "/overview" || pathname === "/chat";
  if (size === "fixed" && hasFeaturedMascot) {
    return null;
  }

  const containerClasses =
    size === "fixed"
      ? "fixed bottom-20 right-5 z-40 w-28 sm:w-32 pointer-events-auto select-none outline-none"
      : "relative w-full max-w-[500px] sm:max-w-[500px] mx-auto pointer-events-auto select-none outline-none";

  return (
    <PackageMascot
      options={{ ...mascotOptions, size: size === "fixed" ? 112 : "100%" }}
      className={`${containerClasses} ${className ?? ""}`.trim()}
      onReady={(instance) => {
        unregisterRef.current?.();
        unregisterRef.current = registerMascotInstance(instance);
      }}
    />
  );
}
