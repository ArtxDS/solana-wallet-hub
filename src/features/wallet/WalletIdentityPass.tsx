"use client";

import { useSolanaNetwork } from "@/providers/SolanaProvider";
import { ArrowDownLeft, ArrowUpRight, ExternalLink, Lock } from "lucide-react";
import { useEffect, useState } from "react";
import { useWalletPass, type WalletPassProps } from "./hooks/useWalletPass";
import { ReceiveModal } from "./ReceiveModal";
import { SolanaQR } from "./SolanaQR";
import { WalletDisconnectSlider } from "./WalletDisconnectSlider";
import {
  PassBalanceAmount,
  PassChangeBadge,
  PassIdentity,
  PassSparkline,
  PassStatus,
} from "./WalletPassParts";

const CHART_QR_ROTATE_MS = 10_000;

// Desktop layout of the wallet credential. WalletPassAsideContent is the mobile one.
export function WalletIdentityPass({
  walletName,
  walletIcon,
  address,
  balance,
  balanceLoading,
  isDisconnecting,
  onSend,
  onDisconnect,
}: WalletPassProps) {
  const { networkLabel } = useSolanaNetwork();
  const pass = useWalletPass({ address, balance });
  const [receiveModalOpen, setReceiveModalOpen] = useState(false);
  const [showQrThumb, setShowQrThumb] = useState(false);

  useEffect(() => {
    if (receiveModalOpen) return;

    const interval = window.setInterval(() => {
      setShowQrThumb((visible) => !visible);
    }, CHART_QR_ROTATE_MS);

    return () => window.clearInterval(interval);
  }, [receiveModalOpen]);

  const openReceive = () => {
    setShowQrThumb(false);
    setReceiveModalOpen(true);
  };

  return (
    <article
      className="wallet-pass-card"
      aria-label={`Credencial da carteira ${walletName}`}
    >
      <header className="wallet-pass-head">
        <span className="wallet-pass-kicker">Solana Identity</span>
        <PassStatus />
      </header>

      <PassIdentity
        walletName={walletName}
        walletIcon={walletIcon}
        address={address}
        shortAddress={pass.shortAddress}
        copied={pass.copied}
        onCopy={pass.copyAddress}
      />

      <div className="wallet-pass-divider" aria-hidden="true" />

      <div className="wallet-pass-balance">
        <div>
          <span className="wallet-pass-balance-label">Saldo disponível</span>
          <span className="wallet-pass-balance-value">
            <PassBalanceAmount
              loading={balanceLoading && balance === null}
              formattedBalance={pass.formattedBalance}
            />
          </span>
        </div>

        <div className="wallet-pass-balance-chart" data-show-qr={showQrThumb}>
          <div className="wallet-pass-chart-layer" aria-hidden={showQrThumb}>
            <PassChangeBadge
              change={pass.change}
              trend={pass.trend}
              loading={pass.historyLoading}
            />
            {pass.historyLoading ? (
              <span
                className="wallet-pass-skeleton wallet-pass-chart-skeleton"
                aria-hidden="true"
              />
            ) : (
              <PassSparkline points={pass.points} trend={pass.trend} />
            )}
          </div>
          <div className="wallet-pass-qr-layer" aria-hidden={!showQrThumb}>
            <span className="wallet-pass-qr-thumb">
              <SolanaQR address={address} size={60} />
            </span>
          </div>
        </div>
      </div>

      <div
        className="wallet-pass-actions"
        role="group"
        aria-label="Ações da carteira"
      >
        <button
          type="button"
          onClick={onSend}
          className="wallet-pass-action wallet-pass-action--send"
        >
          <ArrowUpRight size={15} strokeWidth={2.4} aria-hidden="true" />
          Enviar
        </button>
        <button
          type="button"
          onClick={openReceive}
          className="wallet-pass-action wallet-pass-action--receive"
        >
          <ArrowDownLeft size={15} strokeWidth={2.4} aria-hidden="true" />
          Receber
        </button>
      </div>

      <WalletDisconnectSlider
        onDisconnect={onDisconnect}
        disabled={isDisconnecting}
      />

      <div className="wallet-pass-footer">
        <span className="wallet-pass-secure">
          <Lock size={12} strokeWidth={2} aria-hidden="true" />
          Conexão segura
        </span>
        <button
          type="button"
          onClick={() => void onDisconnect()}
          disabled={isDisconnecting}
          className="wallet-pass-quick-disconnect"
          aria-label="Desconectar carteira agora"
        >
          Desconectar agora
          <ExternalLink size={11} strokeWidth={2} aria-hidden="true" />
        </button>
      </div>

      <ReceiveModal
        isOpen={receiveModalOpen}
        onClose={() => setReceiveModalOpen(false)}
        address={address}
        networkLabel={networkLabel}
      />
    </article>
  );
}
