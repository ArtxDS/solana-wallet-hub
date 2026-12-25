"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { CardId } from "./types";

export const ASSISTANT_STATE_EVENT = "solana-wallet:assistant-state";

type AssistantRequest = {
  id: number;
  card: CardId;
};

type AssistantLauncherValue = {
  request: AssistantRequest | null;
  openAssistant: (card: CardId) => void;
  consumeRequest: (id: number) => void;
};

const noop = () => {};

const AssistantLauncherContext = createContext<AssistantLauncherValue>({
  request: null,
  openAssistant: noop,
  consumeRequest: noop,
});

export function AssistantLauncherProvider({
  children,
}: {
  children: ReactNode;
}) {
  const requestIdRef = useRef(0);
  const [request, setRequest] = useState<AssistantRequest | null>(null);

  const openAssistant = useCallback((card: CardId) => {
    requestIdRef.current += 1;
    setRequest({ id: requestIdRef.current, card });
  }, []);

  const consumeRequest = useCallback((id: number) => {
    setRequest((current) => (current?.id === id ? null : current));
  }, []);

  const value = useMemo(
    () => ({ request, openAssistant, consumeRequest }),
    [consumeRequest, openAssistant, request],
  );

  return (
    <AssistantLauncherContext.Provider value={value}>
      {children}
    </AssistantLauncherContext.Provider>
  );
}

export function useAssistantLauncher() {
  return useContext(AssistantLauncherContext);
}
