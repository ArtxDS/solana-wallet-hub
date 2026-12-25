"use client";

import { getSolanaErrorUserMessage } from "@/lib/solana/errorMessages";
import { getSolanaErrorCode } from "@/lib/solana/errors";
import { shortenAddress } from "@/lib/solana/format";
import {
  TRANSFER_ISSUE_MESSAGES,
  validateSolTransfer,
} from "@/lib/solana/validation";
import { useToast } from "@artxds/widget-kit";
import { useWallet } from "@solana/wallet-adapter-react";
import { useCallback, useRef } from "react";
import { useSolTransfer } from "./useSolTransfer";

// "unconfirmed": sent, but the network did not answer in time. It may still go
// through, so it must not be offered again as if it had failed.
export type TransferOutcome = "confirmed" | "unconfirmed" | "failed";

type UseTransferRequestOptions = {
  // Also reports each outcome as text, for the assistant conversation.
  notify?: (message: string) => void;
  onWalletRequired?: () => void;
};

export function useTransferRequest({
  notify,
  onWalletRequired,
}: UseTransferRequestOptions = {}) {
  const { publicKey } = useWallet();
  const { showToast } = useToast();
  const { sendTransfer } = useSolTransfer();
  const inFlightRef = useRef(false);

  const requestTransfer = useCallback(
    async ({
      to,
      amountSol,
    }: {
      to: string;
      amountSol: number;
    }): Promise<TransferOutcome> => {
      if (!publicKey) {
        onWalletRequired?.();
        notify?.("Conecte sua carteira para concluir a transferência.");
        return "failed";
      }

      if (inFlightRef.current) return "failed";

      const issue = validateSolTransfer({
        to,
        amountSol,
        fromAddress: publicKey.toBase58(),
      });

      if (issue) {
        const description = TRANSFER_ISSUE_MESSAGES[issue];
        showToast({ variant: "error", title: "Transferência", description });
        notify?.(
          `Não foi possível preparar a transferência: ${description.charAt(0).toLowerCase()}${description.slice(1)}`,
        );
        return "failed";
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
          description: `${amountSol.toFixed(6)} SOL enviados para ${shortenAddress(to, 4, "…")}.`,
        });
        notify?.(
          `Transferência concluída: ${amountSol.toFixed(6)} SOL para ${shortenAddress(to)}. Assinatura: ${signature}`,
        );
        return "confirmed";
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
        notify?.(
          cancelled
            ? "Transferência cancelada pelo usuário."
            : `Falha na transferência: ${message}`,
        );
        return getSolanaErrorCode(error) === "confirmation_unknown"
          ? "unconfirmed"
          : "failed";
      } finally {
        inFlightRef.current = false;
      }
    },
    [notify, onWalletRequired, publicKey, sendTransfer, showToast],
  );

  return { requestTransfer };
}
