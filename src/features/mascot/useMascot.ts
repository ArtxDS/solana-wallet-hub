"use client";

import { useMascotContext } from "./MascotProvider";

export function useMascot() {
  return useMascotContext();
}
