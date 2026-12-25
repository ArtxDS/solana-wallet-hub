"use client";

import { getSolanaErrorUserMessage } from "@/lib/solana/errorMessages";
import { validateSolTransfer } from "@/lib/solana/validation";
import { useToast } from "@artxds/widget-kit";
import { useWallet } from "@solana/wallet-adapter-react";
import { useCallback, useRef } from "react";
import { useSolTransfer } from "./useSolTransfer";

type UseAssistantTransferOptions = {
  notify: (message: string) => void;
  onWalletRequired: () => void;
};

export function useAssistantTransfer({
  notify,
  onWalletRequired,
}: UseAssistantTransferOptions) {
  const { publicKey } = useWallet();
  const { showToast } = useToast();
  const { sendTransfer } = useSolTransfer();
  const inFlightRef = useRef(false);

  const requestTransfer = useCallback(
    async ({ to, amountSol }: { to: string; amountSol: number }) => {
      if (!publicKey) {
        onWalletRequired();
        notify("Conecte sua carteira para concluir a transferência.");
        return;
      }

      if (inFlightRef.current) return;

      const issue = validateSolTransfer({
        to,
        amountSol,
        fromAddress: publicKey.toBase58(),
      });

      if (issue === "invalid_address") {
        showToast({
          variant: "error",
          title: "Transferência",
          description: "Endereço de destino inválido.",
        });
        notify(
          "Não foi possível preparar a transferência: endereço de destino inválido.",
        );
        return;
      }
      if (issue === "same_address") {
        showToast({
          variant: "error",
          title: "Transferência",
          description: "O destino deve ser diferente da origem.",
        });
        notify(
          "Não foi possível preparar a transferência: o destino deve ser diferente da origem.",
        );
        return;
      }
      if (issue === "invalid_amount") {
        showToast({
          variant: "error",
          title: "Transferência",
          description: "Valor de transferência inválido.",
        });
        notify(
          "Não foi possível preparar a transferência: valor de transferência inválido.",
        );
        return;
      }

      inFlightRef.current = true;

      showToast({
        variant: "loading",
        title: "Transferência",
        description: "Aguardando assinatura da carteira...",
      });

      try {
        const { signature } = await sendTransfer({
          to,
          amountSol,
          onBeforeSign: () => {
            showToast({
              variant: "loading",
              title: "Transferência",
              description: "Enviando transação...",
            });
          },
        });

        showToast({
          variant: "success",
          title: "Transferência concluída",
          description: `${amountSol.toFixed(6)} SOL enviados para ${to.slice(0, 4)}…${to.slice(-4)}.`,
        });
        notify(
          `Transferência concluída: ${amountSol.toFixed(6)} SOL para ${to.slice(0, 4)}...${to.slice(-4)}. Assinatura: ${signature}`,
        );
      } catch (error) {
        const message = getSolanaErrorUserMessage(error);
        const cancelled =
          message.toLowerCase().includes("recusada") ||
          message.toLowerCase().includes("cancel");

        showToast({
          variant: cancelled ? "warning" : "error",
          title: cancelled ? "Transferência cancelada" : "Falha na transferência",
          description: cancelled ? "Operação cancelada pelo usuário." : message,
        });
        notify(
          cancelled
            ? "Transferência cancelada pelo usuário."
            : `Falha na transferência: ${message}`,
        );
      } finally {
        inFlightRef.current = false;
      }
    },
    [
      notify,
      onWalletRequired,
      publicKey,
      sendTransfer,
      showToast,
    ],
  );

  return { requestTransfer };
}
