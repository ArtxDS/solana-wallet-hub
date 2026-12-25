"use client";

import { AssistantProvider } from "@artxds/widget-kit/assistant";
import type {
  AssistantActionEvent,
  AssistantDisplayState,
} from "@artxds/widget-kit/assistant";
import type { MascotMood } from "@/features/mascot";

import { useCallback, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { AssistantScenePanelBody } from "./AssistantScenePanelBody";
import { AssistantWalletAuthProvider } from "./AssistantWalletAuthContext";
import { TransferProposalCard } from "./TransferProposalCard";
import { WalletAuthCardRenderer } from "./WalletAuthCard";
import { ASSISTANT_LABELS_PT_BR } from "./lib/assistantLabels";
import { buildAssistantContext } from "./lib/assistantContext";
import { getTransport } from "./lib/assistantTransport";
import { buildInitialMessages } from "./lib/initialMessages";
import { assistantSessionKey } from "./lib/session";
import { actionRequiresSignature } from "./lib/signature";
import { useAssistantWalletAuth } from "./lib/useAssistantWalletAuth";
import {
  CARD_MODE_MAP,
  CARD_SIDE_MAP,
  MODE_SUGGESTIONS,
  MODE_TITLE,
  type CardId,
} from "./lib/types";

export type AssistantScenePanelVariant = "overlay" | "page";

export type AssistantScenePanelProps = {
  activeCardId: CardId;
  panelRef?: React.RefObject<HTMLDivElement | null>;
  address: string | null | undefined;
  network: string;
  isMainnet: boolean;
  onClose: () => void;
  onAction?: (event: AssistantActionEvent) => void | Promise<void>;
  transferNotifierRef?: React.RefObject<((message: string) => void) | null>;
  onDisplayStateChange?: (state: AssistantDisplayState) => void;
  setMood?: (mood: MascotMood | null) => void;
  positionStyle?: React.CSSProperties;
  isClosing?: boolean;
  variant?: AssistantScenePanelVariant;
};

export function AssistantScenePanel({
  activeCardId,
  panelRef,
  address,
  network,
  isMainnet,
  onClose,
  onAction,
  transferNotifierRef,
  onDisplayStateChange,
  setMood,
  positionStyle,
  isClosing = false,
  variant = "overlay",
}: AssistantScenePanelProps) {
  const side = CARD_SIDE_MAP[activeCardId];
  const mode = CARD_MODE_MAP[activeCardId] ?? "balance";
  const title = MODE_TITLE[mode];
  const [portalRoot, setPortalRoot] = useState<HTMLElement | null>(null);
  const [pendingAction, setPendingAction] = useState<AssistantActionEvent | null>(
    null,
  );
  const walletAuthState = useAssistantWalletAuth(address, network);
  const auth = walletAuthState?.auth ?? null;
  const isSigning = walletAuthState?.isSigning ?? false;
  const signNow = useMemo(
    () => walletAuthState?.signNow ?? (async () => null),
    [walletAuthState?.signNow],
  );

  useEffect(() => {
    if (variant === "page") return;
    const frame = window.requestAnimationFrame(() => setPortalRoot(document.body));
    return () => window.cancelAnimationFrame(frame);
  }, [variant]);

  const initialMessages = useMemo(
    () => buildInitialMessages({ mode, isMainnet, address, activeCardId }),
    [mode, isMainnet, address, activeCardId],
  );

  const context = useMemo(
    () => buildAssistantContext(address, network, mode, isMainnet, auth),
    [address, network, mode, isMainnet, auth],
  );

  const transport = getTransport();

  const handleClose = useCallback(() => {
    if (variant !== "page") onDisplayStateChange?.("closed");
    onClose();
  }, [onClose, onDisplayStateChange, variant]);

  const handleDisplayStateChange = useCallback(
    (state: AssistantDisplayState) => {
      onDisplayStateChange?.(state);
      if (variant === "page" && state !== "open") onClose();
    },
    [onClose, onDisplayStateChange, variant],
  );

  const handleAction = useCallback(
    async (event: AssistantActionEvent) => {
      const action = event.action ?? event.button?.action;

      if (actionRequiresSignature(action) && !auth) {
        setPendingAction(event);
        return;
      }

      await onAction?.(event);
    },
    [auth, onAction],
  );

  const handleRequestSignature = useCallback(async () => {
    const payload = await signNow();
    const action = pendingAction;

    setPendingAction(null);
    if (!payload || !action) return;

    await onAction?.(action);
  }, [onAction, pendingAction, signNow]);

  const walletAuthContextValue = useMemo(
    () => ({ auth, signNow, address, network, mode, isMainnet }),
    [address, auth, isMainnet, mode, network, signNow],
  );

  const panel = (
    <>
      {variant === "overlay" && (
        <div
          className="assistant-scene-overlay"
          aria-hidden="true"
          onClick={handleClose}
        />
      )}
      <div
        ref={panelRef}
        className="assistant-scene-panel-wrap"
        data-variant={variant}
        data-side={variant === "overlay" ? side : undefined}
        data-closing={
          variant === "overlay" && isClosing ? "true" : undefined
        }
        style={variant === "overlay" ? positionStyle : undefined}
      >
        <AssistantWalletAuthProvider value={walletAuthContextValue}>
          <AssistantProvider
            key={assistantSessionKey(activeCardId, address)}
            transport={transport}
            components={{
              "transfer-proposal": TransferProposalCard,
              "wallet-auth": WalletAuthCardRenderer,
            }}
            assistantAvatar="/icons/solana/mascot-pfp.png"
            context={context}
            initialMessages={initialMessages}
            defaultDisplayState="open"
            onDisplayStateChange={handleDisplayStateChange}
            onAction={handleAction}
            labels={ASSISTANT_LABELS_PT_BR}
            suggestions={MODE_SUGGESTIONS[mode]}
            assistantBubble
            userBubble
            classNames={{
              root: "wk-assistant",
              panel: "assistant-scene-panel",
              header: "assistant-scene-panel-header",
            }}
          >
            <AssistantScenePanelBody
              title={title}
              mode={mode}
              panelRef={panelRef}
              address={address}
              network={network}
              isMainnet={isMainnet}
              isWalletConnected={Boolean(address)}
              walletAuth={auth}
              initialMessages={initialMessages}
              onClose={handleClose}
              onRequestSignature={handleRequestSignature}
              pendingAction={pendingAction}
              isSigning={isSigning}
              transferNotifierRef={transferNotifierRef}
              setMood={setMood}
            />
          </AssistantProvider>
        </AssistantWalletAuthProvider>
      </div>
    </>
  );

  if (variant === "page") return panel;
  if (!portalRoot) return null;

  return createPortal(panel, portalRoot);
}
