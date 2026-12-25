"use client";

import { AssistantScene } from "@/features/assistant";
import {
  type MascotMood,
  MascotWithEvents,
} from "@/features/mascot";
import { WalletConnectModal } from "@/features/wallet/WalletConnectModal";
import { SendSolModal } from "./SendSolModal";
import { WalletHubHero } from "./WalletHubHero";
import { useWalletHubActions } from "./useWalletHubActions";
import { ASSISTANT_STATE_EVENT } from "@/features/assistant";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";

export function WalletHub() {
  const pathname = usePathname();
  const router = useRouter();
  const {
    publicKey,
    network,
    isMainnet,
    holoItems,
    assistantSceneRef,
    assistantTransferNotifierRef,
    lookAt,
    setMood,
    isWalletConnectModalOpen,
    setIsWalletConnectModalOpen,
    isSendModalOpen,
    setIsSendModalOpen,
    openBalanceAssistant,
    requestAirdrop,
    confirmAssistantTransfer,
  } = useWalletHubActions();

  useEffect(() => {
    if (pathname === "/chat") {
      openBalanceAssistant();
    }
  }, [pathname, openBalanceAssistant]);

  useEffect(() => {
    if (pathname !== "/chat") return;
    const handler = (event: Event) => {
      const detail = (event as CustomEvent<{ open?: boolean }>).detail;
      if (detail && detail.open === false) {
        router.push("/");
      }
    };
    document.addEventListener(ASSISTANT_STATE_EVENT, handler);
    return () => document.removeEventListener(ASSISTANT_STATE_EVENT, handler);
  }, [pathname, router]);

  return (
    <div className="app-shell explore-home relative flex-1 min-h-0 flex flex-col">
      <WalletHubHero />

      <section className="explore-mascot" aria-label="Acesso rápido com mascote">
        <AssistantScene
          ref={assistantSceneRef}
          items={holoItems}
          ariaLabel="Ações rápidas da carteira"
          address={publicKey?.toBase58() ?? null}
          network={network}
          isMainnet={isMainnet}
          setMood={setMood}
          lookAt={lookAt}
          transferNotifierRef={assistantTransferNotifierRef}
          onHoverChange={(info) => {
            if (info) {
              lookAt(info.element);
              setMood((info.mood as MascotMood) || "happy");
            } else {
              lookAt(null);
              setMood(null);
            }
          }}
          onAirdropAction={requestAirdrop}
          onTransferConfirm={confirmAssistantTransfer}
        >
          <MascotWithEvents size="inline" />
        </AssistantScene>
      </section>

      <div className="mascot-gradient-overlay" aria-hidden="true" />

      <WalletConnectModal
        open={isWalletConnectModalOpen}
        onClose={() => setIsWalletConnectModalOpen(false)}
      />
      <SendSolModal
        open={isSendModalOpen}
        onClose={() => setIsSendModalOpen(false)}
      />
    </div>
  );
}
