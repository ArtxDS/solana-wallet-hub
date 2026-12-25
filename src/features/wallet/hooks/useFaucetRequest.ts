"use client";

import { useAssistantWalletAuth } from "@/features/assistant";
import { useMascot } from "@/features/mascot";
import { useSolanaBalance } from "@/hooks/useSolanaBalance";
import type { WalletAuthPayload } from "@/lib/solana/wallet-auth";
import { useWallet } from "@solana/wallet-adapter-react";
import { useToast } from "@artxds/widget-kit";
import { useCallback, useRef } from "react";

type UseFaucetRequestOptions = {
  notify: (message: string) => void;
  onWalletRequired: () => void;
};

function postFaucetRequest(address: string, walletAuth?: WalletAuthPayload) {
  return fetch("/api/faucet", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ address, walletAuth }),
  });
}

export function useFaucetRequest({
  notify,
  onWalletRequired,
}: UseFaucetRequestOptions) {
  const { publicKey } = useWallet();
  const { showToast } = useToast();
  const { emit } = useMascot();
  const { refetch: refetchBalance } = useSolanaBalance();
  const { signNow } = useAssistantWalletAuth(publicKey?.toBase58(), "devnet");
  const inFlightRef = useRef(false);

  const requestAirdrop = useCallback(
    async (requestedAddress?: string) => {
      const targetAddress =
        requestedAddress && publicKey && requestedAddress === publicKey.toBase58()
          ? requestedAddress
          : publicKey?.toBase58();

      if (!publicKey || !targetAddress) {
        onWalletRequired();
        showToast({
          variant: "error",
          title: "Conecte sua carteira",
          description:
            "É necessário conectar sua carteira para solicitar airdrop no Devnet.",
        });
        notify("Conecte sua carteira para solicitar o airdrop.");
        return;
      }

      if (inFlightRef.current) return;
      inFlightRef.current = true;

      try {
        showToast({
          variant: "success",
          title: "Solicitando airdrop...",
          description: "Enviando solicitação para o faucet Devnet.",
          duration: null,
        });
        let res = await postFaucetRequest(targetAddress);
        // Reuse a recent signature first, then ask for a new one if it was spent.
        for (const force of [false, true]) {
          if (res.status !== 401) break;
          showToast({
            variant: "loading",
            title: "Solicitando airdrop...",
            description: "Confirmando a autorização da carteira.",
          });
          const walletAuth = await signNow({ force });
          if (!walletAuth) break;
          res = await postFaucetRequest(targetAddress, walletAuth);
        }
        const data = await res.json();
        if (!res.ok) {
          const description = data.error || "Não foi possível obter SOL de teste.";
          showToast({
            variant: "error",
            title: "Falha no airdrop",
            description,
          });
          emit({ type: "faucet:error" });
          notify(`Falha no airdrop: ${description}`);
        } else {
          showToast({
            variant: "success",
            title: "Airdrop concluído!",
            description: `Foram creditados ${data.amount} SOL na sua carteira!`,
          });
          emit({ type: "faucet:success" });
          refetchBalance();
          notify(
            `Airdrop concluído: ${data.amount} SOL creditados. Assinatura: ${data.signature}`,
          );
        }
      } catch {
        showToast({
          variant: "error",
          title: "Erro de conexão",
          description: "Não foi possível conectar ao faucet no momento.",
        });
        emit({ type: "faucet:error" });
        notify("Erro de conexão ao solicitar airdrop.");
      } finally {
        inFlightRef.current = false;
      }
    },
    [
      emit,
      notify,
      onWalletRequired,
      publicKey,
      refetchBalance,
      showToast,
      signNow,
    ],
  );

  return { requestAirdrop };
}
