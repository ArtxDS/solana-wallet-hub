"use client";

import { X } from "lucide-react";
import { useEffect, useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { createPortal } from "react-dom";
import { SolanaQR } from "./SolanaQR";
import { useSolanaNetwork } from "@/providers/SolanaProvider";

type ReceiveModalProps = {
  isOpen: boolean;
  onClose: () => void;
  address: string;
  networkLabel?: string;
};

export function ReceiveModal({
  isOpen,
  onClose,
  address,
  networkLabel,
}: ReceiveModalProps) {
  const { networkLabel: currentNetworkLabel } = useSolanaNetwork();
  const modalRef = useRef<HTMLDivElement | null>(null);
  const previousActiveElement = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      previousActiveElement.current = document.activeElement as HTMLElement;
      document.body.style.overflow = "hidden";
      modalRef.current?.focus();
    } else {
      document.body.style.overflow = "";
      previousActiveElement.current?.focus();
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

return createPortal(
    <AnimatePresence>
      <motion.div
        key="receive-modal-overlay"
        className="receive-modal-overlay"
        role="presentation"
        aria-hidden="true"
        onClick={onClose}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.18, ease: "easeOut" }}
      />
      <div className="receive-modal" role="dialog" aria-modal="true" aria-label="Receber SOL">
        <motion.div
          ref={modalRef}
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.98 }}
          transition={{ type: "spring", stiffness: 400, damping: 32, mass: 0.8 }}
        >
          <button
            type="button"
            className="receive-modal-close"
            aria-label="Fechar"
            onClick={onClose}
          >
            <X size={18} strokeWidth={2.4} />
          </button>

          <div className="receive-modal-content">
            <div className="receive-modal-header">
              <div className="receive-modal-title-row">
                <h2 className="receive-modal-title">Receber SOL</h2>
                <span className="receive-modal-badge">
                  <span className="receive-modal-badge-dot" aria-hidden="true" />
                  {networkLabel ?? currentNetworkLabel ?? "Solana"}
                </span>
              </div>
              <p className="receive-modal-subtitle">
                Escaneie o QR code para enviar fundos a este endereço.
              </p>
            </div>

            <div className="receive-modal-qr-wrapper">
              <SolanaQR address={address} size={160} />
            </div>

            <p className="receive-modal-note pt-3">
              Somente SOL e tokens SPL na rede Solana.
            </p>

          </div>
        </motion.div>
      </div>
    </AnimatePresence>,
    document.body,
  );
}