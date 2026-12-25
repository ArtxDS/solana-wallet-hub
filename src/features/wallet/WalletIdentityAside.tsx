"use client";

import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { useEffect, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { useBodyScrollLock } from "@/hooks/useBodyScrollLock";
import { WalletPassAsideContent } from "./WalletPassAsideContent";

type WalletIdentityAsideProps = {
  open: boolean;
  walletName: string;
  walletIcon?: string;
  address: string;
  balance: number | null;
  balanceLoading: boolean;
  isDisconnecting: boolean;
  onSend: () => void;
  onDisconnect: () => Promise<void> | void;
  onClose: () => void;
};

export function WalletIdentityAside({
  open,
  walletName,
  walletIcon,
  address,
  balance,
  balanceLoading,
  isDisconnecting,
  onSend,
  onDisconnect,
  onClose,
}: WalletIdentityAsideProps) {
  useBodyScrollLock(open);

  useEffect(() => {
    if (!open) return;
    const handler = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [open, onClose]);

  const portalRoot = useSyncExternalStore(
    () => () => {},
    () => document.documentElement,
    () => null,
  );

  if (!portalRoot) return null;

  return createPortal(
    <AnimatePresence>
      {open ? (
        <>
          <motion.div
            key="wallet-aside-overlay"
            className="wallet-aside-overlay"
            role="presentation"
            aria-hidden="true"
            onClick={onClose}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
          />
          <motion.aside
            key="wallet-aside-panel"
            className="wallet-aside-panel"
            role="dialog"
            aria-label="Credencial da carteira"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 380, damping: 34, mass: 0.8 }}
          >
            <button
              type="button"
              className="wallet-aside-close"
              aria-label="Fechar"
              onClick={onClose}
            >
              <X size={18} strokeWidth={2.4} />
            </button>
            <div className="wallet-aside-content">
              <WalletPassAsideContent
                walletName={walletName}
                walletIcon={walletIcon}
                address={address}
                balance={balance}
                balanceLoading={balanceLoading}
                isDisconnecting={isDisconnecting}
                onSend={onSend}
                onDisconnect={onDisconnect}
              />
            </div>
          </motion.aside>
        </>
      ) : null}
    </AnimatePresence>,
    portalRoot,
  );
}
