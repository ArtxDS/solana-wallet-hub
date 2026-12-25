"use client";

import { useSolNetworkMetrics } from "@/hooks/useSolNetworkMetrics";
import { useSolanaNetwork } from "@/providers/SolanaProvider";
import { WalletAdapterNetwork } from "@solana/wallet-adapter-base";
import { ArrowUpRight, RotateCw, Shield } from "lucide-react";
import { useWalletPass, type WalletPassProps } from "./hooks/useWalletPass";
import { SolanaQR } from "./SolanaQR";
import { WalletDisconnectSlider } from "./WalletDisconnectSlider";
import {
  PassBalanceAmount,
  PassChangeBadge,
  PassCopyButton,
  PassIdentity,
  PassSparkline,
  PassStatus,
} from "./WalletPassParts";

function formatTps(tps: number | null): string {
  if (tps === null) return "—";
  return tps >= 1000 ? `${(tps / 1000).toFixed(1)}k` : Math.round(tps).toString();
}

// Mobile layout of the wallet credential. WalletIdentityPass is the desktop one.
export function WalletPassAsideContent({
  walletName,
  walletIcon,
  address,
  balance,
  balanceLoading,
  isDisconnecting,
  onSend,
  onDisconnect,
}: WalletPassProps) {
  const { networkLabel, isMainnet, setNetwork } = useSolanaNetwork();
  const { tps, avgFeeSol, isLoading: metricsLoading } = useSolNetworkMetrics();
  const pass = useWalletPass({ address, balance });

  const usdValue =
    pass.priceUsd && balance !== null
      ? (balance * pass.priceUsd).toLocaleString("pt-BR", {
          style: "currency",
          currency: "USD",
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })
      : "—";
  const averageFee =
    !metricsLoading && avgFeeSol !== null ? `${avgFeeSol.toFixed(6)} SOL` : "—";

  return (
    <div className="wallet-pass-aside-content">
      <header className="wallet-pass-head">
        <PassStatus />
      </header>

      <PassIdentity
        walletName={walletName}
        walletIcon={walletIcon}
        address={address}
        shortAddress={pass.shortAddress}
        copied={pass.copied}
        onCopy={pass.copyAddress}
      >
        <span className="wallet-pass-network-badge">{networkLabel}</span>
      </PassIdentity>

      <div className="wallet-pass-divider" aria-hidden="true" />

      <section
        className="wallet-pass-balance-block"
        aria-label="Saldo e variação de preço"
      >
        <div className="wallet-pass-balance-header">
          <span className="wallet-pass-balance-label">Saldo disponível</span>
          <PassChangeBadge
            change={pass.change}
            trend={pass.trend}
            loading={pass.historyLoading}
            className="wallet-pass-change--block"
          />
        </div>

        <div className="wallet-pass-balance-values">
          <div className="wallet-pass-balance-primary">
            <PassBalanceAmount
              loading={balanceLoading && balance === null}
              formattedBalance={pass.formattedBalance}
              skeletonClassName="wallet-pass-balance-skeleton--block"
            />
          </div>
          <span className="wallet-pass-balance-usd">{usdValue}</span>
        </div>

        <div className="wallet-pass-balance-chart">
          {pass.historyLoading ? (
            <span
              className="wallet-pass-skeleton wallet-pass-chart-skeleton--block"
              aria-hidden="true"
            />
          ) : (
            <PassSparkline points={pass.points} trend={pass.trend} />
          )}
        </div>
      </section>

      <button
        type="button"
        onClick={onSend}
        className="wallet-pass-action wallet-pass-action--send"
      >
        <ArrowUpRight size={15} strokeWidth={2.4} aria-hidden="true" />
        Enviar
      </button>

      <section
        className="wallet-pass-receive-section"
        aria-labelledby="receive-heading"
      >
        <div className="wallet-pass-receive-head">
          <h3 id="receive-heading" className="wallet-pass-receive-title">
            Receber {networkLabel}
          </h3>
          <span className="wallet-pass-receive-status">
            <span className="wallet-pass-receive-status-dot" aria-hidden="true" />
            QR pronto
          </span>
        </div>

        <div className="wallet-pass-receive-qr">
          <SolanaQR address={address} />
        </div>

        <div className="wallet-pass-receive-address">
          <span className="wallet-pass-receive-address-text" title={address}>
            {address}
          </span>
          <PassCopyButton copied={pass.copied} onCopy={pass.copyAddress} />
        </div>

        <p className="wallet-pass-receive-note">
          Envie apenas SOL e tokens SPL para este endereço.
        </p>
      </section>

      <div className="wallet-pass-network-info" aria-label="Informações da rede">
        <div className="wallet-pass-network-info-row">
          <div className="wallet-pass-network-info-item">
            <span className="wallet-pass-network-info-label">TPS</span>
            <span className="wallet-pass-network-info-value">
              {metricsLoading ? "—" : formatTps(tps)}
            </span>
          </div>
          <div className="wallet-pass-network-info-divider" aria-hidden="true" />
          <div className="wallet-pass-network-info-item">
            <span className="wallet-pass-network-info-label">Taxa</span>
            <span className="wallet-pass-network-info-value">{averageFee}</span>
          </div>
          <div className="wallet-pass-network-info-divider" aria-hidden="true" />
          <div className="wallet-pass-network-info-item">
            <span className="wallet-pass-network-info-label">Rede</span>
            <span className="wallet-pass-network-info-value network">
              {networkLabel}
            </span>
          </div>
        </div>
      </div>

      <footer className="wallet-pass-footer">
        <div className="wallet-pass-disconnect-wrapper">
          <WalletDisconnectSlider
            onDisconnect={onDisconnect}
            disabled={isDisconnecting}
          />
        </div>

        <div className="wallet-pass-security-section">
          <div className="wallet-pass-secure">
            <Shield size={12} strokeWidth={2} aria-hidden="true" />
            Conexão criptografada
          </div>

          <button
            type="button"
            onClick={() =>
              setNetwork(
                isMainnet
                  ? WalletAdapterNetwork.Devnet
                  : WalletAdapterNetwork.Mainnet,
              )
            }
            className="wallet-pass-network-toggle"
            aria-label="Alternar rede"
            aria-pressed={isMainnet}
          >
            <RotateCw size={10} strokeWidth={2} aria-hidden="true" />
            {isMainnet ? "MAINNET" : "DEVNET"}
          </button>
        </div>
      </footer>
    </div>
  );
}
