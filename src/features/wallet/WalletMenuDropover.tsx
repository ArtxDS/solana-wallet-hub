"use client";

import { useAssistantLauncher } from "@/features/assistant";
import { useBodyScrollLock } from "@/hooks/useBodyScrollLock";
import { useSolanaBalance } from "@/hooks/useSolanaBalance";
import { ClientPortal } from "@/providers/ClientPortal";
import { useWallet } from "@solana/wallet-adapter-react";
import { useToast } from "@artxds/widget-kit";
import { AnimatePresence, motion } from "framer-motion";
import { Wallet } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { WalletIdentityPass } from "./WalletIdentityPass";
import { WalletIdentityAside } from "./WalletIdentityAside";

type PanelPosition = {
  top: number;
  right: number;
};

export function WalletMenuDropover() {
  const {
    connected,
    publicKey,
    wallet,
    disconnect,
    disconnecting,
  } = useWallet();
  const { balance, isLoading: isBalanceLoading } = useSolanaBalance();
  const { showToast } = useToast();
  const { openAssistant } = useAssistantLauncher();
  const pathname = usePathname();
  const router = useRouter();

  const [open, setOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [panelPosition, setPanelPosition] = useState<PanelPosition | null>(
    null,
  );
  const rootRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const pendingSendRef = useRef(false);

  useEffect(() => {
    const mql = window.matchMedia("(max-width: 1023px)");
    const update = () => setIsMobile(mql.matches);
    update();
    mql.addEventListener("change", update);
    return () => mql.removeEventListener("change", update);
  }, []);

  const isOpen = open && connected;
  const walletIcon = wallet?.adapter.icon;

  const walletName = wallet?.adapter.name ?? "Carteira";
  const address = publicKey?.toBase58() ?? "";

  useBodyScrollLock(isOpen);

  const updatePanelPosition = useCallback(() => {
    const rect = triggerRef.current?.getBoundingClientRect();
    if (!rect) return;

    setPanelPosition({
      top: rect.bottom + 4,
      right: Math.max(8, window.innerWidth - rect.right - 6),
    });
  }, []);

  const closeMenu = useCallback(() => {
    setOpen(false);
    window.requestAnimationFrame(() => triggerRef.current?.focus());
  }, []);

  useEffect(() => {
    if (!isOpen) return;

    updatePanelPosition();

    const handleResize = () => updatePanelPosition();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeMenu();
    };

    window.addEventListener("resize", handleResize);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("resize", handleResize);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [closeMenu, isOpen, updatePanelPosition]);

  const handleTriggerClick = () => {
    if (!connected) {
      router.push("/chat?card=balance");
      return;
    }

    if (open) {
      setOpen(false);
      return;
    }

    updatePanelPosition();
    setOpen(true);
  };

  const handleSend = useCallback(() => {
    setOpen(false);
    if (pathname === "/") {
      openAssistant("send");
      return;
    }
    pendingSendRef.current = true;
    router.push("/");
  }, [openAssistant, pathname, router]);

  useEffect(() => {
    if (pathname !== "/" || !pendingSendRef.current) return;
    pendingSendRef.current = false;
    openAssistant("send");
  }, [openAssistant, pathname]);

  const handleDisconnect = useCallback(async () => {
    try {
      await disconnect();
      setOpen(false);
      showToast({
        variant: "success",
        title: "Carteira desconectada",
        description: "Sua carteira foi desconectada com segurança.",
      });
    } catch {
      showToast({
        variant: "error",
        title: "Não foi possível desconectar",
        description: "Tente novamente em instantes.",
      });
    }
  }, [disconnect, showToast]);

  let triggerContent: React.ReactNode;
  if (connected && walletIcon) {
    triggerContent = (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={walletIcon}
        alt=""
        aria-hidden="true"
        draggable={false}
        className="h-full w-full object-cover"
      />
    );
  } else if (connected) {
    triggerContent = (
      <Wallet
        size={18}
        strokeWidth={2.3}
        className="wallet-menu-trigger-icon"
        aria-hidden="true"
      />
    );
  } else {
    triggerContent = (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src="/icons/solana/mascot-pfp.png"
        alt=""
        aria-hidden="true"
        draggable={false}
        className="h-full w-full object-cover max-[639px]:object-contain max-[639px]:p-0.5"
      />
    );
  }

  return (
    <div
      ref={rootRef}
      className={`wallet-menu-root ${connected ? "" : "min-[640px]:!hidden"}`}
    >
      <button
        ref={triggerRef}
        type="button"
        onClick={handleTriggerClick}
        aria-haspopup={connected ? "dialog" : undefined}
        aria-expanded={connected ? isOpen : undefined}
        aria-label={
          connected
            ? `Abrir credencial da carteira ${walletName}`
            : "Abrir assistente"
        }
        title={connected ? walletName : "Abrir assistente"}
        className="wallet-menu-trigger max-[639px]:h-8 max-[639px]:w-8 max-[639px]:!border-[#a855f7]/45 max-[639px]:!bg-[linear-gradient(135deg,#9945FF_0%,#ab9ff2_100%)] max-[639px]:shadow-[0_4px_16px_rgba(153,69,255,0.35)]"
      >
        {triggerContent}
        <span className="wallet-menu-trigger-dot" aria-hidden="true" />
      </button>

      <ClientPortal>
        {isMobile ? (
          <WalletIdentityAside
            open={isOpen}
            walletName={walletName}
            walletIcon={walletIcon}
            address={address}
            balance={balance}
            balanceLoading={isBalanceLoading}
            isDisconnecting={disconnecting}
            onSend={handleSend}
            onDisconnect={handleDisconnect}
            onClose={closeMenu}
          />
        ) : (
        <AnimatePresence>
          {isOpen ? (
            <motion.div
              key="wallet-menu-overlay"
              className="wallet-menu-overlay"
              role="presentation"
              aria-hidden="true"
              onMouseDown={closeMenu}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, transition: { duration: 0.12, ease: "easeIn" } }}
              transition={{ duration: 0.18, ease: "easeOut" }}
            />
          ) : null}
          {isOpen ? (
            <motion.div
              key="wallet-menu-panel"
              className="wallet-menu-panel"
              role="dialog"
              aria-label="Credencial da carteira"
              style={
                {
                  "--wallet-menu-top": `${panelPosition?.top ?? 76}px`,
                  "--wallet-menu-right": `${panelPosition?.right ?? 16}px`,
                  transformOrigin: "top right",
                } as CSSProperties
              }
              initial={{ opacity: 0, y: -16, scale: 0.955 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{
                opacity: 0,
                y: -6,
                scale: 0.975,
                transition: { duration: 0.13, ease: "easeIn" },
              }}
              transition={{ type: "spring", stiffness: 430, damping: 30, mass: 0.82 }}
            >
              <WalletIdentityPass
                walletName={walletName}
                walletIcon={walletIcon}
                address={address}
                balance={balance}
                balanceLoading={isBalanceLoading}
                isDisconnecting={disconnecting}
                onSend={handleSend}
                onDisconnect={handleDisconnect}
              />
            </motion.div>
          ) : null}
        </AnimatePresence>
        )}
      </ClientPortal>
    </div>
  );
}
