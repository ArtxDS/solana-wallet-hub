"use client";

import { isFirstVisit, writeStorage } from "@/utils/storage";
import { useSyncExternalStore } from "react";
import { ONBOARDING_STORAGE_KEY } from "./storageKey";

// "unknown" is what the server renders: it cannot tell a first visit apart.
// "intro" is the animation between the last question and the page.
export type OnboardingPhase =
  | "unknown"
  | "welcome"
  | "intro"
  | "tour"
  | "done";

let phase: OnboardingPhase | null = null;
const listeners = new Set<() => void>();

function getPhase(): OnboardingPhase {
  phase ??= isFirstVisit(ONBOARDING_STORAGE_KEY) ? "welcome" : "done";
  return phase;
}

function setPhase(next: "intro" | "tour" | "done"): void {
  phase = next;
  // Saved as soon as the questions end, so a reload never asks twice.
  writeStorage(ONBOARDING_STORAGE_KEY, "done");
  if (next === "intro") document.documentElement.dataset.onboarding = "intro";
  else delete document.documentElement.dataset.onboarding;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function startIntro(): void {
  setPhase("intro");
}

export function startTour(): void {
  setPhase("tour");
}

export function finishOnboarding(): void {
  setPhase("done");
}

export function useOnboardingPhase(): OnboardingPhase {
  return useSyncExternalStore(subscribe, getPhase, () => "unknown");
}
