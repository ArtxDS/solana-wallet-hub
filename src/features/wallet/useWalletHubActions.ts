"use client";

import {
  type AssistantSceneHandle,
  useAssistantLauncher,
} from "@/features/assistant";
import { useMascot } from "@/features/mascot";
import { useOnboardingPhase } from "@/features/onboarding";
import { useSolanaBalance } from "@/hooks/useSolanaBalance";
import { formatSolAmount, shortenAddress } from "@/lib/solana/format";
import { useSolanaNetwork } from "@/providers/SolanaProvider";
import type { WalletSnapshot } from "@/types/wallet";
import { useWallet } from "@solana/wallet-adapter-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createHoloItems } from "./holoItems";
import { useFaucetRequest } from "./hooks/useFaucetRequest";
import { useTransferRequest } from "./hooks/useTransferRequest";

export function useWalletHubActions() {
  const {
    connected,
    publicKey,
    wallet: selectedWallet,
  } = useWallet();
  const { network, networkLabel, isMainnet } = useSolanaNetwork();
  const { balance: onChainBalance } = useSolanaBalance();
  const { lookAt, setMood, emit } = useMascot();
  const { openAssistant } = useAssistantLauncher();
  const onboardingPhase = useOnboardingPhase();

  const assistantSceneRef = useRef<AssistantSceneHandle | null>(null);
  const assistantTransferNotifierRef = useRef<((message: string) => void) | null>(
    null,
  );
  const prevConnectedForHoloRef = useRef(connected);

  const [isWalletConnectModalOpen, setIsWalletConnectModalOpen] =
    useState(false);
  const [isSendModalOpen, setIsSendModalOpen] = useState(false);

  const notifyAssistant = useCallback((message: string) => {
    assistantTransferNotifierRef.current?.(message);
  }, []);

  const openWalletConnect = useCallback(() => {
    setIsWalletConnectModalOpen(true);
  }, []);

  const openSendModal = useCallback(() => {
    setIsSendModalOpen(true);
  }, []);

  const openBalanceAssistant = useCallback(() => {
    openAssistant("balance");
  }, [openAssistant]);

  const pokeMascot = useCallback(() => {
    emit({ type: "ui:poke" });
  }, [emit]);

  const { requestTransfer } = useTransferRequest({
    notify: notifyAssistant,
    onWalletRequired: openWalletConnect,
  });
  const { requestAirdrop } = useFaucetRequest({
    notify: notifyAssistant,
    onWalletRequired: openWalletConnect,
  });

  useEffect(() => {
    if (connected && !prevConnectedForHoloRef.current) {
      assistantSceneRef.current?.replayEntrance();
    }
    prevConnectedForHoloRef.current = connected;
  }, [connected]);

  useEffect(() => {
    if (onboardingPhase === "intro") {
      assistantSceneRef.current?.replayEntrance();
    }
  }, [onboardingPhase]);

  const activeWallet: WalletSnapshot = useMemo(() => {
    const address = publicKey?.toBase58() ?? "";

    return {
      isConnected: Boolean(connected && publicKey),
      name: selectedWallet?.adapter.name ?? "Carteira",
      address,
      shortAddress: shortenAddress(address),
      balance:
        onChainBalance === null
          ? "— SOL"
          : formatSolAmount(onChainBalance) + " SOL",
      network,
    };
  }, [
    connected,
    network,
    onChainBalance,
    publicKey,
    selectedWallet,
  ]);

  const holoItems = useMemo(
    () =>
      createHoloItems(
        activeWallet,
        isMainnet,
        openWalletConnect,
        openSendModal,
      ),
    [activeWallet, isMainnet, openSendModal, openWalletConnect],
  );

  return {
    publicKey,
    network,
    networkLabel,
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
    pokeMascot,
    requestAirdrop,
    confirmAssistantTransfer: requestTransfer,
  };
}
