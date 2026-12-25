"use client";

import {
  AssistantComposer,
  AssistantPanel,
  AssistantSuggestions,
  MessageList,
  type AssistantSuggestion,
} from "@artxds/widget-kit/assistant";
import type { MascotMood } from "@/features/mascot";
import type { WalletAuthPayload } from "@/lib/solana/wallet-auth";
import { ChevronDown, ChevronUp } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { AssistantSheetHandle } from "./AssistantSheetHandle";
import { AssistantWalletProviders } from "./AssistantWalletProviders";
import { WalletAssetsSummary } from "./WalletAssetsSummary";
import { useAssistantPanelEffects } from "./lib/useAssistantPanelEffects";
import { useAvailableWallets } from "./lib/useAvailableWallets";
import { MODE_SUGGESTIONS, type AssistantMode } from "./lib/types";
import type { ChatMessage } from "@artxds/widget-kit/assistant/core";
import type { AssistantActionEvent } from "@artxds/widget-kit/assistant";
import { describeSignatureReason } from "./lib/signature";

type AssistantScenePanelBodyProps = {
  title: string;
  mode: NonNullable<AssistantMode>;
  panelRef?: React.RefObject<HTMLDivElement | null>;
  address: string | null | undefined;
  network: string;
  isMainnet: boolean;
  isWalletConnected: boolean;
  walletAuth: WalletAuthPayload | null;
  initialMessages: readonly ChatMessage[];
  onClose: () => void;
  onRequestSignature?: () => void | Promise<void>;
  pendingAction?: AssistantActionEvent | null;
  isSigning?: boolean;
  transferNotifierRef?: React.RefObject<((message: string) => void) | null>;
  setMood?: (mood: MascotMood | null) => void;
};

export function AssistantScenePanelBody({
  title,
  mode,
  panelRef,
  address,
  network,
  isMainnet,
  isWalletConnected,
  walletAuth,
  initialMessages,
  onClose,
  onRequestSignature,
  pendingAction,
  isSigning,
  transferNotifierRef,
  setMood,
}: AssistantScenePanelBodyProps) {
  const { messages, send, status } = useAssistantPanelEffects({
    address,
    network,
    mode,
    isMainnet,
    walletAuth,
    initialMessages,
    setMood,
    transferNotifierRef,
  });
  const { availableWallets, select } = useAvailableWallets();
  const [usedSuggestions, setUsedSuggestions] = useState<Set<string>>(
    () => new Set(),
  );
  const [suggestionsOpen, setSuggestionsOpen] = useState(true);

  useEffect(() => {
    if (status !== "submitting") return;
    const timeoutId = window.setTimeout(() => setSuggestionsOpen(false), 0);
    return () => window.clearTimeout(timeoutId);
  }, [status]);

  const userPrompts = new Set(
    messages.flatMap((message) =>
      message.role === "user"
        ? message.parts.flatMap((part) =>
            part.type === "text" ? [part.text] : [],
          )
        : [],
    ),
  );
  const availableSuggestions = MODE_SUGGESTIONS[mode].filter(
    (suggestion) => !usedSuggestions.has(suggestion) && !userPrompts.has(suggestion),
  );
  const networkLabel = network === "mainnet-beta" ? "Mainnet" : "Devnet";
  const signatureReason = pendingAction
    ? describeSignatureReason(pendingAction, networkLabel)
    : null;

  const signaturePrompt = pendingAction ? (
    <div
      className="assistant-signature-prompt border-t border-white/[0.07] px-3 py-3"
      role="status"
    >
      <p className="mb-2 text-sm text-white/80">
        Precisamos da sua assinatura de mensagem {signatureReason}
      </p>
      <button
        type="button"
        className="assistant-signature-prompt-btn rounded-full border border-white/15 bg-white/[0.08] px-4 py-2 text-sm font-medium text-white transition hover:bg-white/[0.14] disabled:opacity-60"
        onClick={() => void onRequestSignature?.()}
        disabled={Boolean(isSigning)}
      >
        {isSigning ? "Assinando…" : "Assinar mensagem"}
      </button>
    </div>
  ) : null;

  const isWalletConnectVariant =
    (mode === "balance" || mode === "send") && !isWalletConnected;
  const isSendConnectVariant = mode === "send" && !isWalletConnected;
  const isOnline = status !== "error";

  const handleSuggestionSelect = useCallback(
    (suggestion: AssistantSuggestion) => {
      const prompt =
        typeof suggestion === "string"
          ? suggestion
          : suggestion.prompt ?? suggestion.label;

      setUsedSuggestions((previous) => new Set(previous).add(prompt));
      void send(prompt).catch(() => undefined);
    },
    [send],
  );

  const handleWalletSelect = useCallback(
    (walletName: Parameters<typeof select>[0]) => {
      select(walletName);
    },
    [select],
  );

  const renderPanelContent = () => {
    if (isSendConnectVariant) {
      return (
        <>
          <MessageList className="min-h-0 flex-1 px-3 py-2" />
          <div className="assistant-send-connect-providers">
            <AssistantWalletProviders
              wallets={availableWallets}
              onSelect={handleWalletSelect}
            />
          </div>
          <AssistantComposer className="border-t border-white/[0.07] px-3 pb-3 pt-2" />
        </>
      );
    }

    if (isWalletConnectVariant) {
      return (
        <div className="assistant-wallet-connect" aria-label="Conectar carteira">
          <div className="assistant-wallet-connect-intro">
            Olá! Conecte sua carteira para ver seus ativos e interagir na rede
            Solana.
          </div>
          <AssistantWalletProviders
            wallets={availableWallets}
            onSelect={handleWalletSelect}
          />
        </div>
      );
    }

    if (mode === "balance" && address) {
      return (
        <>
          <div className="assistant-balance-scroll">
            <MessageList className="min-h-0 flex-1 px-3 py-2" />
            <WalletAssetsSummary
              address={address}
              network={network}
              isMainnet={isMainnet}
            />
          </div>
          {signaturePrompt}
          <AssistantComposer className="border-t border-white/[0.07] px-3 pb-3 pt-2" />
        </>
      );
    }

    return (
      <>
        <MessageList className="min-h-0 flex-1 px-3 py-2" />
        {availableSuggestions.length > 0 && (
          <div
            className={
              suggestionsOpen ? "relative px-2 pb-1" : "relative px-2 pb-0"
            }
          >
            <div className="flex justify-end">
              <button
                type="button"
                className="flex h-6 w-6 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-white/60 transition hover:bg-white/[0.08] hover:text-white"
                onClick={() => setSuggestionsOpen((open) => !open)}
                aria-label={
                  suggestionsOpen
                    ? "Minimizar sugestões"
                    : "Expandir sugestões"
                }
                title={
                  suggestionsOpen
                    ? "Minimizar sugestões"
                    : "Expandir sugestões"
                }
              >
                {suggestionsOpen ? (
                  <ChevronDown size={13} />
                ) : (
                  <ChevronUp size={13} />
                )}
              </button>
            </div>
            <div
              className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out ${
                suggestionsOpen
                  ? "grid-rows-[1fr] opacity-100"
                  : "grid-rows-[0fr] opacity-0"
              }`}
            >
              <div className="overflow-hidden">
                <AssistantSuggestions
                  suggestions={availableSuggestions}
                  onSelect={handleSuggestionSelect}
                />
              </div>
            </div>
          </div>
        )}
        {signaturePrompt}
        <AssistantComposer className="border-t border-white/[0.07] px-3 pb-3 pt-2" />
      </>
    );
  };

  return (
    <AssistantPanel
      className={`assistant-scene-panel ${mode === "balance" ? "assistant-scene-panel--balance" : ""}`}
      showHeader={false}
    >
      <AssistantSheetHandle panelRef={panelRef} />
      <div className="assistant-scene-panel-header" role="banner">
        <span
          className="assistant-scene-panel-status-dot"
          aria-label={isOnline ? "Online" : "Offline"}
          title={isOnline ? "Assistente online" : "Assistente offline"}
        />
        <span className="assistant-scene-panel-title">
          {isWalletConnectVariant ? "Conectar Carteira" : title}
        </span>
        <button
          type="button"
          className="assistant-scene-panel-btn"
          aria-label="Fechar painel"
          onClick={onClose}
          title="Fechar"
        >
          ✕
        </button>
      </div>

      {renderPanelContent()}
    </AssistantPanel>
  );
}
