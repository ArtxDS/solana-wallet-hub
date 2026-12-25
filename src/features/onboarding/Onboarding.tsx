"use client";

import { useAssistantLauncher } from "@/features/assistant";
import { useSolanaNetwork } from "@/providers/SolanaProvider";
import { prepareClick } from "@/utils/click-sound";
import { WalletAdapterNetwork } from "@solana/wallet-adapter-base";
import { useCallback, useEffect, useState } from "react";
import { GuidedTour } from "./GuidedTour";
import {
  finishOnboarding,
  startIntro,
  startTour,
  useOnboardingPhase,
} from "./onboardingStore";
import type { OnboardingAnswers } from "./questions";
import { WelcomeScreen } from "./WelcomeScreen";

// Match the animations in onboarding.css.
const INTRO_MS = 1300;
const REDUCED_INTRO_MS = 200;
// Lets the cards arrive before a panel opens over them.
const GOAL_DELAY_MS = 600;
// While the first question is being read.
const PREPARE_SOUND_MS = 600;

export function Onboarding() {
  const phase = useOnboardingPhase();
  const { network, isMainnet, setNetwork } = useSolanaNetwork();
  const { openAssistant } = useAssistantLauncher();
  const [answers, setAnswers] = useState<OnboardingAnswers | null>(null);

  const isOpen = phase === "welcome" || phase === "tour";

  useEffect(() => {
    if (!isOpen) return;
    const timer = window.setTimeout(prepareClick, PREPARE_SOUND_MS);
    return () => window.clearTimeout(timer);
  }, [isOpen]);

  const enterApp = useCallback(() => {
    finishOnboarding();
    if (answers && answers.goal !== "explore") openAssistant(answers.goal);
    setAnswers(null);
  }, [answers, openAssistant]);

  useEffect(() => {
    if (phase !== "intro") return;

    const isBeginner = answers?.experience === "beginner";
    const opensPanel = !isBeginner && answers?.goal !== "explore";
    let delay = INTRO_MS + (opensPanel ? GOAL_DELAY_MS : 0);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      delay = REDUCED_INTRO_MS;
    }

    const timer = window.setTimeout(isBeginner ? startTour : enterApp, delay);
    return () => window.clearTimeout(timer);
  }, [answers, enterApp, phase]);

  if (phase === "done") return null;

  if (phase === "tour") {
    return (
      <GuidedTour
        isMainnet={isMainnet}
        needsWallet={answers?.wallet === "no"}
        onComplete={enterApp}
        onSkip={() => {
          setAnswers(null);
          finishOnboarding();
        }}
      />
    );
  }

  return (
    <WelcomeScreen
      onFinish={(nextAnswers) => {
        setAnswers(nextAnswers);
        setNetwork(
          nextAnswers.experience === "beginner"
            ? WalletAdapterNetwork.Devnet
            : (nextAnswers.network ?? network),
        );
        startIntro();
      }}
    />
  );
}
