"use client";

import { WalletConnectModal } from "@/features/wallet/WalletConnectModal";
import { useWalletHubActions } from "@/features/wallet/useWalletHubActions";
import type { AssistantActionEvent } from "@artxds/widget-kit/assistant";
import type { CardId } from "./lib/types";
import { useRouter } from "next/navigation";
import { useCallback } from "react";
import { AssistantScenePanel } from "./AssistantScenePanel";

type MobileChatPageProps = {
  initialCard: CardId;
};

export function MobileChatPage({ initialCard }: MobileChatPageProps) {
  const router = useRouter();
  const {
    publicKey,
    network,
    isMainnet,
    assistantTransferNotifierRef,
    isWalletConnectModalOpen,
    setIsWalletConnectModalOpen,
    requestAirdrop,
    confirmAssistantTransfer,
  } = useWalletHubActions();

  const handleClose = useCallback(() => {
    router.push("/");
  }, [router]);

  const handleAction = useCallback(
    (event: AssistantActionEvent) => {
      const action = event.action ?? event.button?.action;
      const payload = event.payload as
        | { to?: string; amountSol?: number; address?: string }
        | undefined;

      if (action === "airdrop" || action === "request_faucet") {
        void requestAirdrop(payload?.address);
        return;
      }

      if (action === "confirm_transfer" && payload?.to) {
        if (typeof payload.amountSol === "number") {
          void confirmAssistantTransfer({
            to: payload.to,
            amountSol: payload.amountSol,
          });
        }
      }
    },
    [confirmAssistantTransfer, requestAirdrop],
  );

  return (
    <div className="assistant-chat-page">
      <AssistantScenePanel
        variant="page"
        activeCardId={initialCard}
        address={publicKey?.toBase58() ?? null}
        network={network}
        isMainnet={isMainnet}
        onClose={handleClose}
        onAction={handleAction}
        transferNotifierRef={assistantTransferNotifierRef}
      />
      <WalletConnectModal
        open={isWalletConnectModalOpen}
        onClose={() => setIsWalletConnectModalOpen(false)}
      />
    </div>
  );
}
