"use client";

import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { useEffect, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { useBodyScrollLock } from "@/hooks/useBodyScrollLock";
import type { WalletPassProps } from "./hooks/useWalletPass";
import { WalletPassAsideContent } from "./WalletPassAsideContent";

type WalletIdentityAsideProps = WalletPassProps & {
  open: boolean;
  onClose: () => void;
};

export function WalletIdentityAside({
  open,
  onClose,
  ...passProps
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
            exit={{ x: "100%", transition: { duration: 0.14, ease: "easeIn" } }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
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
              <WalletPassAsideContent {...passProps} />
            </div>
          </motion.aside>
        </>
      ) : null}
    </AnimatePresence>,
    portalRoot,
  );
}
