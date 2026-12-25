"use client";

import { useAssistant } from "@artxds/widget-kit/assistant";
import { useToast } from "@artxds/widget-kit";
import type { MascotMood } from "@/features/mascot";
import type { WalletAuthPayload } from "@/lib/solana/wallet-auth";
import { useEffect, useRef } from "react";
import { buildAssistantContext } from "./assistantContext";
import type { AssistantMode } from "./types";
import type { ChatMessage } from "@artxds/widget-kit/assistant/core";

type UseAssistantPanelEffectsOptions = {
  address: string | null | undefined;
  network: string;
  mode: NonNullable<AssistantMode>;
  isMainnet: boolean;
  walletAuth: WalletAuthPayload | null;
  initialMessages: readonly ChatMessage[];
  setMood?: (mood: MascotMood | null) => void;
  transferNotifierRef?: React.RefObject<((message: string) => void) | null>;
};

export function useAssistantPanelEffects({
  address,
  network,
  mode,
  isMainnet,
  walletAuth,
  initialMessages,
  setMood,
  transferNotifierRef,
}: UseAssistantPanelEffectsOptions) {
  const { status, error, messages, send, setContext, reset } = useAssistant();
  const resetSession = reset as (messages?: readonly ChatMessage[]) => void;
  const { showToast } = useToast();
  const lastToastErrorRef = useRef<string | null>(null);
  const seenToolErrorsRef = useRef<Set<string>>(new Set());
  const previousNetworkRef = useRef(network);

  useEffect(() => {
    if (!transferNotifierRef) return;
    transferNotifierRef.current = (message: string) => {
      void send(message).catch(() => undefined);
    };
    return () => {
      transferNotifierRef.current = null;
    };
  }, [send, transferNotifierRef]);

  useEffect(() => {
    setContext(
      buildAssistantContext(address, network, mode, isMainnet, walletAuth),
    );
  }, [address, isMainnet, mode, network, setContext, walletAuth]);

  useEffect(() => {
    if (previousNetworkRef.current === network) return;
    previousNetworkRef.current = network;
    resetSession(initialMessages);
  }, [initialMessages, network, resetSession]);

  useEffect(() => {
    if (!error) {
      lastToastErrorRef.current = null;
      return;
    }

    if (error.code === "aborted") return;

    if (lastToastErrorRef.current !== error.message) {
      lastToastErrorRef.current = error.message;
      showToast({
        variant: "error",
        title: "Falha no assistente",
        description:
          error.message || "Não foi possível concluir a solicitação do assistente.",
      });
    }
  }, [error, showToast]);

  useEffect(() => {
    for (const message of messages) {
      for (const part of message.parts) {
        if (part.type !== "tool-result" || !part.isError) continue;
        if (seenToolErrorsRef.current.has(part.toolCallId)) continue;
        seenToolErrorsRef.current.add(part.toolCallId);
        const output = (part as { output?: unknown }).output;
        const description =
          typeof output === "string" && output.trim().length > 0
            ? output
            : "Não foi possível executar esta operação.";
        if (description.toLowerCase().includes("cancelada")) continue;
        showToast({ variant: "error", title: "Ferramenta", description });
      }
    }
  }, [messages, showToast]);

  useEffect(() => {
    const greetingTimer = window.setTimeout(() => setMood?.("greeting"), 0);
    const idleTimer = window.setTimeout(() => setMood?.("idle"), 1800);
    return () => {
      window.clearTimeout(greetingTimer);
      window.clearTimeout(idleTimer);
    };
  }, [setMood]);

  useEffect(() => {
    if (status === "error") {
      setMood?.("error");
    } else if (
      status === "submitting" ||
      status === "thinking" ||
      status === "executing-tool" ||
      status === "streaming"
    ) {
      setMood?.("loading");
    } else if (status === "awaiting-confirmation") {
      setMood?.("serious");
    } else if (status === "idle") {
      setMood?.("happy");
    }
  }, [status, setMood]);

  useEffect(() => {
    const hasProposal = messages.some((message) =>
      message.parts.some(
        (part) =>
          part.type === "component" &&
          (part as { component?: string }).component === "transfer-proposal",
      ),
    );
    if (hasProposal) setMood?.("serious");
  }, [messages, setMood]);

  return { status, error, messages, send };
}
