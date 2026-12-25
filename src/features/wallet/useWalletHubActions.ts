"use client";

import {
  type AssistantSceneHandle,
  useAssistantLauncher,
} from "@/features/assistant";
import { useMascot } from "@/features/mascot";
import { useSolanaBalance } from "@/hooks/useSolanaBalance";
import { formatSolAmount, shortenAddress } from "@/lib/solana/format";
import { useSolanaNetwork } from "@/providers/SolanaProvider";
import type { WalletSnapshot } from "@/types/wallet";
import { useWallet } from "@solana/wallet-adapter-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createHoloItems } from "./holoItems";
import { useAssistantTransfer } from "./hooks/useAssistantTransfer";
import { useFaucetRequest } from "./hooks/useFaucetRequest";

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

  const assistantSceneRef = useRef<AssistantSceneHandle | null>(null);
  const assistantTransferNotifierRef = useRef<((message: string) => void) | null>(
    null,
  );
  const prevConnectedForHoloRef = useRef(connected);

  const [isWalletConnectModalOpen, setIsWalletConnectModalOpen] =
    useState(false);

  const notifyAssistant = useCallback((message: string) => {
    assistantTransferNotifierRef.current?.(message);
  }, []);

  const openWalletConnect = useCallback(() => {
    setIsWalletConnectModalOpen(true);
  }, []);

  const openSendAssistant = useCallback(() => {
    openAssistant("send");
  }, [openAssistant]);

  const openBalanceAssistant = useCallback(() => {
    openAssistant("balance");
  }, [openAssistant]);

  const pokeMascot = useCallback(() => {
    emit({ type: "ui:poke" });
  }, [emit]);

  const { requestTransfer } = useAssistantTransfer({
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
        openSendAssistant,
      ),
    [activeWallet, isMainnet, openSendAssistant, openWalletConnect],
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
    openSendAssistant,
    openBalanceAssistant,
    pokeMascot,
    requestAirdrop,
    confirmAssistantTransfer: requestTransfer,
  };
}
