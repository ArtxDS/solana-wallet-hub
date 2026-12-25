"use client";

import { Modal } from "@/components/ui/modal";
import { useSolanaBalance } from "@/hooks/useSolanaBalance";
import { useSolanaNetwork } from "@/providers/SolanaProvider";
import { useWallet } from "@solana/wallet-adapter-react";
import { useState } from "react";
import { useTransferRequest } from "./hooks/useTransferRequest";
import { SendSolForm, type SolTransferDraft } from "./SendSolForm";

type SendSolModalProps = {
  open: boolean;
  onClose: () => void;
};

export function SendSolModal({ open, onClose }: SendSolModalProps) {
  const { publicKey } = useWallet();
  const { balance } = useSolanaBalance();
  const { networkLabel, isMainnet } = useSolanaNetwork();
  const { requestTransfer } = useTransferRequest();
  // Lives here, not in the form, so closing and reopening the modal cannot start
  // a second transfer while one is still being confirmed.
  const [isSending, setIsSending] = useState(false);

  const handleConfirm = async (draft: SolTransferDraft) => {
    setIsSending(true);
    const outcome = await requestTransfer(draft);
    setIsSending(false);
    if (outcome !== "failed") onClose();
  };

  return (
    <Modal
      open={open && publicKey !== null}
      onClose={onClose}
      title="Enviar SOL"
      description={`Rede ${networkLabel}`}
    >
      {publicKey ? (
        <SendSolForm
          fromAddress={publicKey.toBase58()}
          balance={balance}
          networkLabel={networkLabel}
          isMainnet={isMainnet}
          isSending={isSending}
          onConfirm={(draft) => void handleConfirm(draft)}
        />
      ) : null}
    </Modal>
  );
}
