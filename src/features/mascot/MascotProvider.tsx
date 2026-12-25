"use client";

import { createMascot } from "@artxds/widget-kit";
import type { MascotInstance } from "@artxds/widget-kit";
import type { LookTarget as PackageLookTarget } from "@artxds/widget-kit/core";
import { isFirstVisit, readStorage, writeStorage } from "@/utils/storage";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { getReaction, MOOD_PRIORITY } from "./events";
import type { MascotEvent, MascotMood } from "./events";
import { MESSAGES } from "./messages";
import { mascotOptions } from "./options";
import { getMascotInstances } from "./registry";
import { safely } from "./safe";

export type LookTarget = PackageLookTarget;

export type MascotContextValue = {
  mood: MascotMood;
  message: string | undefined;
  muted: boolean;
  setMuted: (v: boolean) => void;
  emit: (event: MascotEvent) => void;
  setMood: (mood: MascotMood | null, message?: string) => void;
  lookAt: (target: LookTarget) => void;
  wave: () => void;
  blink: (double?: boolean) => void;
  registerWave: (fn: () => void) => () => void;
  registerBlink: (fn: (double?: boolean) => void) => () => void;
};

export const MascotContext = createContext<MascotContextValue | null>(null);

const DYNAMIC_MOODS = new Set(["transfer:high_value", "network:changed"]);

export function MascotProvider({ children }: { children: ReactNode }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const instanceRef = useRef<MascotInstance | null>(null);
  const [mood, setMoodState] = useState<MascotMood>("idle");
  const [lastSpeech, setLastSpeech] = useState<string | undefined>(undefined);
  const [muted, setMutedState] = useState(false);

  const revertTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const moodRequestIdRef = useRef(0);
  const moodPriorityRef = useRef(0);
  const moodExpiresAtRef = useRef(0);
  const persistentMoodRef = useRef<MascotMood>("idle");
  const waveListenersRef = useRef<Set<() => void>>(new Set());
  const blinkListenersRef = useRef<Set<(double?: boolean) => void>>(new Set());

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const next = createMascot(host, { ...mascotOptions, size: 1 });
    host.style.display = "none";
    instanceRef.current = next;

    const originalMute = next.mute.bind(next);
    next.mute = (value: boolean) => {
      setMutedState(value);
      originalMute(value);
      writeStorage("mascot:muted", String(value));
    };

    const unsubs: Array<() => void> = [];
    unsubs.push(
      next.on("moodchange", (event) => {
        setMoodState(event.mood as MascotMood);
      })
    );
    unsubs.push(
      next.on("speech", (content) => {
        const text =
          typeof content === "string"
            ? content
            : [content.title, content.text].filter(Boolean).join(" ");
        setLastSpeech(text || undefined);
      })
    );

    if (readStorage("mascot:muted") === "true") {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setMutedState(true);
      next.mute(true);
    }

    if (isFirstVisit("mascot:onboarded")) {
      writeStorage("mascot:onboarded", "true");
      setTimeout(() => {
        if (!instanceRef.current) return;
        next.setMood("happy");
        next.say(MESSAGES.ONBOARDING);
        setTimeout(() => {
          if (!instanceRef.current) return;
          next.setMood("idle");
        }, 5000);
      }, 1500);
    }

    return () => {
      unsubs.forEach((fn) => fn());
      next.destroy();
      instanceRef.current = null;
    };
  }, []);

  const applyMood = useCallback((nextMood: MascotMood, message?: string, durationMs?: number) => {
    const now = Date.now();
    const priority = MOOD_PRIORITY[nextMood] ?? 0;
    if (now < moodExpiresAtRef.current && priority < moodPriorityRef.current) {
      return;
    }

    if (revertTimerRef.current) {
      clearTimeout(revertTimerRef.current);
      revertTimerRef.current = null;
    }

    moodRequestIdRef.current += 1;
    const requestId = moodRequestIdRef.current;
    moodPriorityRef.current = priority;
    moodExpiresAtRef.current = durationMs ? now + durationMs : 0;
    if (!durationMs) persistentMoodRef.current = nextMood;

    setMoodState(nextMood);
    const inst = instanceRef.current;
    safely(() => inst?.setMood(nextMood));
    for (const visible of getMascotInstances()) {
      safely(() => visible.setMood(nextMood));
    }

    if (message) {
      safely(() => inst?.say(message));
      for (const visible of getMascotInstances()) {
        safely(() => visible.say(message));
      }
    }

    if (durationMs) {
      revertTimerRef.current = setTimeout(() => {
        if (moodRequestIdRef.current !== requestId) return;
        const base = persistentMoodRef.current;
        moodPriorityRef.current = MOOD_PRIORITY[base] ?? 0;
        moodExpiresAtRef.current = 0;
        setMoodState(base);
        safely(() => instanceRef.current?.setMood(base));
        for (const visible of getMascotInstances()) {
          safely(() => visible.setMood(base));
        }
        revertTimerRef.current = null;
      }, durationMs);
    }
  }, []);

  const emit = useCallback(
    (event: MascotEvent) => {
      const inst = instanceRef.current;
      if (!inst) return;
      if (muted) return;

      if (revertTimerRef.current) {
        clearTimeout(revertTimerRef.current);
        revertTimerRef.current = null;
      }

      const reaction = getReaction(event);
      inst.emit(event.type, event);
      for (const visible of getMascotInstances()) {
        safely(() => visible.emit(event.type, event));
      }

      if (DYNAMIC_MOODS.has(event.type)) {
        applyMood(reaction.mood, reaction.message, reaction.durationMs);
      }

      const duration =
        reaction.durationMs ?? (reaction.mood === "loading" ? 30000 : undefined);
      if (duration) {
        revertTimerRef.current = setTimeout(() => {
          setMoodState("idle");
          safely(() => inst.setMood("idle"));
          revertTimerRef.current = null;
        }, duration);
      }
    },
    [muted, applyMood]
  );

  const setMood = useCallback((nextMood: MascotMood | null, message?: string) => {
    applyMood(nextMood ?? "idle", message);
  }, [applyMood]);

  const lookAt = useCallback((target: LookTarget) => {
    safely(() => instanceRef.current?.lookAt(target));
    for (const visible of getMascotInstances()) {
      safely(() => visible.lookAt(target));
    }
  }, []);

  const wave = useCallback(() => {
    safely(() => instanceRef.current?.wave());
    for (const visible of getMascotInstances()) {
      safely(() => visible.wave());
    }
    waveListenersRef.current.forEach((fn) => fn());
  }, []);

  const blink = useCallback((double?: boolean) => {
    safely(() => instanceRef.current?.blink(double));
    for (const visible of getMascotInstances()) {
      safely(() => visible.blink(double));
    }
    blinkListenersRef.current.forEach((fn) => fn(double));
  }, []);

  const setMuted = useCallback((value: boolean) => {
    safely(() => instanceRef.current?.mute(value));
    for (const visible of getMascotInstances()) {
      safely(() => visible.mute(value));
    }
  }, []);

  const registerWave = useCallback((fn: () => void) => {
    waveListenersRef.current.add(fn);
    return () => waveListenersRef.current.delete(fn);
  }, []);

  const registerBlink = useCallback((fn: (double?: boolean) => void) => {
    blinkListenersRef.current.add(fn);
    return () => blinkListenersRef.current.delete(fn);
  }, []);

  const value = useMemo<MascotContextValue>(
    () => ({
      mood,
      message: lastSpeech,
      muted,
      setMuted,
      emit,
      setMood,
      lookAt,
      wave,
      blink,
      registerWave,
      registerBlink,
    }),
    [
      mood,
      lastSpeech,
      muted,
      setMuted,
      emit,
      setMood,
      lookAt,
      wave,
      blink,
      registerWave,
      registerBlink,
    ],
  );

  return (
    <MascotContext.Provider value={value}>
      <div ref={hostRef} aria-hidden="true" />
      {children}
    </MascotContext.Provider>
  );
}

export function useMascotContext() {
  const ctx = useContext(MascotContext);
  if (!ctx) {
    return {
      mood: "idle" as MascotMood,
      message: undefined,
      muted: false,
      setMuted: () => {},
      emit: () => {},
      setMood: () => {},
      lookAt: () => {},
      wave: () => {},
      blink: () => {},
      registerWave: () => () => {},
      registerBlink: () => () => {},
    };
  }
  return ctx;
}
