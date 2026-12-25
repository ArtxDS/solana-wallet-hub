"use client";

import { useSolPrice } from "@/hooks/useSolPrice";
import {
  useSolPriceHistory,
  type PricePoint,
} from "@/hooks/useSolPriceHistory";
import { useSolNetworkMetrics } from "@/hooks/useSolNetworkMetrics";
import { formatSolAmount, shortenAddress } from "@/lib/solana/format";
import { WalletAdapterNetwork } from "@solana/wallet-adapter-base";
import { useSolanaNetwork } from "@/providers/SolanaProvider";
import { useToast } from "@artxds/widget-kit";
import {
  ArrowDownRight,
  ArrowUpRight,
  Check,
  Copy,
  RotateCw,
  Shield,
  Wallet,
} from "lucide-react";
import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { SolanaQR } from "./SolanaQR";
import { WalletDisconnectSlider } from "./WalletDisconnectSlider";

type WalletIdentityPassProps = {
  walletName: string;
  walletIcon?: string;
  address: string;
  balance: number | null;
  balanceLoading: boolean;
  isDisconnecting: boolean;
  onSend: () => void;
  onDisconnect: () => Promise<void> | void;
};

const SPARK_WIDTH = 112;
const SPARK_HEIGHT = 38;

function buildSparkline(points: PricePoint[]) {
  if (points.length < 2) return null;

  const prices = points.map((point) => point.price);
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  const range = max - min || 1;
  const paddingY = 4;

  const coords = points.map((point, index) => ({
    x: 1 + (index / (points.length - 1)) * (SPARK_WIDTH - 2),
    y:
      SPARK_HEIGHT -
      paddingY -
      ((point.price - min) / range) * (SPARK_HEIGHT - paddingY * 2),
  }));

  const line = coords
    .map(
      (coord, index) =>
        `${index === 0 ? "M" : "L"} ${coord.x.toFixed(1)} ${coord.y.toFixed(1)}`,
    )
    .join(" ");
  const area = `${line} L ${SPARK_WIDTH - 1} ${SPARK_HEIGHT} L 1 ${SPARK_HEIGHT} Z`;

  return { line, area };
}

function formatChange(change: number) {
  let sign = "";
  if (change > 0) {
    sign = "+";
  } else if (change < 0) {
    sign = "-";
  }

  return `${sign}${Math.abs(change).toLocaleString("pt-BR", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })}%`;
}

function PassSparkline({
  points,
  loading,
  trend,
}: {
  points: PricePoint[];
  loading: boolean;
  trend: "up" | "down";
}) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const lineId = `wallet-pass-line-${uid}`;
  const areaId = `wallet-pass-area-${uid}`;
  const chart = useMemo(() => buildSparkline(points), [points]);

  if (loading) {
    return (
      <span
        className="wallet-pass-skeleton wallet-pass-chart-skeleton"
        aria-hidden="true"
      />
    );
  }

  const endColor =
    trend === "up" ? "var(--pass-chart-up)" : "var(--pass-chart-down)";

  return (
    <svg
      viewBox={`0 0 ${SPARK_WIDTH} ${SPARK_HEIGHT}`}
      className="wallet-pass-sparkline"
      role="img"
      aria-label="Variação do preço do SOL nas últimas 24 horas"
    >
      <defs>
        <linearGradient id={lineId} x1="0" y1="0" x2="1" y2="0">
          <stop
            offset="0%"
            style={{ stopColor: "var(--pass-chart-start)" }}
          />
          <stop offset="100%" style={{ stopColor: endColor }} />
        </linearGradient>
        <linearGradient id={areaId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" style={{ stopColor: endColor, stopOpacity: 0.28 }} />
          <stop offset="100%" style={{ stopColor: endColor, stopOpacity: 0 }} />
        </linearGradient>
      </defs>
      {chart ? (
        <>
          <path d={chart.area} fill={`url(#${areaId})`} />
          <path
            d={chart.line}
            fill="none"
            stroke={`url(#${lineId})`}
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="wallet-pass-sparkline-line"
          />
        </>
      ) : (
        <path
          d="M2 27 C 18 24, 34 12, 52 20 S 86 29, 110 15"
          fill="none"
          stroke="rgba(157, 148, 178, 0.45)"
          strokeWidth="1.6"
          strokeDasharray="3 4"
          strokeLinecap="round"
        />
      )}
    </svg>
  );
}

export function WalletPassAsideContent({
  walletName,
  walletIcon,
  address,
  balance,
  balanceLoading,
  isDisconnecting,
  onSend,
  onDisconnect,
}: WalletIdentityPassProps) {
  const { networkLabel, network, setNetwork } = useSolanaNetwork();
  const { showToast } = useToast();
  const { points, isLoading: historyLoading } = useSolPriceHistory("1D");
  const { change24h, priceUsd } = useSolPrice();
  const { tps, avgFeeSol, isLoading: metricsLoading } = useSolNetworkMetrics();
  const [copied, setCopied] = useState(false);
  const copyTimeoutRef = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (copyTimeoutRef.current !== null) {
        window.clearTimeout(copyTimeoutRef.current);
      }
    },
    [],
  );

  const change = useMemo(() => {
    if (points.length >= 2) {
      const first = points[0]?.price;
      const last = points[points.length - 1]?.price;
      if (first && last !== undefined) {
        return ((last - first) / first) * 100;
      }
    }

    return change24h;
  }, [change24h, points]);

  const trend: "up" | "down" = change !== null && change < 0 ? "down" : "up";
  const shortAddress = shortenAddress(address, 4, "…");
  const decimals =
    balance !== null && balance > 0 && balance < 0.001 ? 6 : 4;
  const formattedBalance =
    balance === null ? "—" : formatSolAmount(balance, decimals);
  const usdValue = priceUsd && balance !== null
    ? (balance * priceUsd).toLocaleString("pt-BR", {
        style: "currency",
        currency: "USD",
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })
    : "—";



  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(address);
      setCopied(true);
      if (copyTimeoutRef.current !== null) {
        window.clearTimeout(copyTimeoutRef.current);
      }
      copyTimeoutRef.current = window.setTimeout(() => setCopied(false), 1600);
      showToast({
        variant: "success",
        title: "Endereço copiado",
        description: "O endereço da carteira foi copiado para a área de transferência.",
      });
    } catch {
      showToast({
        variant: "error",
        title: "Não foi possível copiar",
        description: "Copie o endereço manualmente.",
      });
    }
  };

  let balanceChangeBadge: React.ReactNode;
  if (change !== null && !historyLoading) {
    balanceChangeBadge = (
      <span
        className={`wallet-pass-change wallet-pass-change--${trend} wallet-pass-change--block`}
      >
        {trend === "up" ? (
          <ArrowUpRight size={11} strokeWidth={2.5} aria-hidden="true" />
        ) : (
          <ArrowDownRight size={11} strokeWidth={2.5} aria-hidden="true" />
        )}
        {formatChange(change)}
      </span>
    );
  } else if (historyLoading) {
    balanceChangeBadge = (
      <span
        className="wallet-pass-skeleton wallet-pass-change-skeleton wallet-pass-change--block"
        aria-hidden="true"
      />
    );
  } else {
    balanceChangeBadge = (
      <span className="wallet-pass-change wallet-pass-change--neutral wallet-pass-change--block">
        24h
      </span>
    );
  }

  let tpsValue = "—";
  if (!metricsLoading && tps !== null) {
    tpsValue =
      tps >= 1000
        ? `${(tps / 1000).toFixed(1)}k`
        : Math.round(tps).toString();
  }

  let averageFeeValue = "—";
  if (!metricsLoading && avgFeeSol !== null) {
    averageFeeValue = `${avgFeeSol.toFixed(6)} SOL`;
  }

  return (
    <div className="wallet-pass-aside-content">
      <header className="wallet-pass-head">
        <span className="wallet-pass-status">
          <span className="wallet-pass-status-dot" aria-hidden="true" />
          Conectada
        </span>
      </header>

      <div className="wallet-pass-identity">
        <span className="wallet-pass-avatar">
          <span className="wallet-pass-avatar-inner">
            {walletIcon ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={walletIcon} alt="" aria-hidden="true" />
            ) : (
              <Wallet
                size={26}
                className="wallet-pass-avatar-fallback"
                aria-hidden="true"
              />
            )}
          </span>
        </span>

        <div className="wallet-pass-identity-copy">
          <h2 className="wallet-pass-name" title={walletName}>
            {walletName}
          </h2>
          <div className="wallet-pass-address-row">
            <span className="wallet-pass-address" title={address}>
              {shortAddress}
            </span>
            <button
              type="button"
              onClick={handleCopy}
              className={`wallet-pass-copy${copied ? " wallet-pass-copy--done" : ""}`}
              aria-label={copied ? "Endereço copiado" : "Copiar endereço"}
              title={copied ? "Copiado" : "Copiar endereço"}
            >
              {copied ? (
                <Check size={12} strokeWidth={2.6} aria-hidden="true" />
              ) : (
                <Copy size={12} strokeWidth={2.2} aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        <span className="wallet-pass-network-badge">{networkLabel}</span>
      </div>

      <div className="wallet-pass-divider" aria-hidden="true" />

      <section className="wallet-pass-balance-block" aria-label="Saldo e variação de preço">
        <div className="wallet-pass-balance-header">
          <span className="wallet-pass-balance-label">Saldo disponível</span>
          {balanceChangeBadge}
        </div>

        <div className="wallet-pass-balance-values">
          <div className="wallet-pass-balance-primary">
            {balanceLoading && balance === null ? (
              <span className="wallet-pass-skeleton wallet-pass-balance-skeleton wallet-pass-balance-skeleton--block" aria-hidden="true" />
            ) : (
              <>
                <strong className="wallet-pass-balance-amount">{formattedBalance}</strong>
                <span className="wallet-pass-balance-unit">SOL</span>
              </>
            )}
          </div>
          <span className="wallet-pass-balance-usd">{usdValue}</span>
        </div>

        <div className="wallet-pass-balance-chart">
          {historyLoading ? (
            <span className="wallet-pass-skeleton wallet-pass-chart-skeleton--block" aria-hidden="true" />
          ) : (
            <PassSparkline points={points} loading={historyLoading} trend={trend} />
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

      <section className="wallet-pass-receive-section" aria-labelledby="receive-heading">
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
          <button
            type="button"
            onClick={handleCopy}
            className={`wallet-pass-copy${copied ? " wallet-pass-copy--done" : ""}`}
            aria-label={copied ? "Endereço copiado" : "Copiar endereço"}
            title={copied ? "Copiado" : "Copiar endereço"}
          >
            {copied ? (
              <Check size={12} strokeWidth={2.6} aria-hidden="true" />
            ) : (
              <Copy size={12} strokeWidth={2.2} aria-hidden="true" />
            )}
          </button>
        </div>

        <p className="wallet-pass-receive-note">
          Envie apenas SOL e tokens SPL para este endereço.
        </p>
      </section>

      <div className="wallet-pass-network-info" aria-label="Informações da rede">
        <div className="wallet-pass-network-info-row">
          <div className="wallet-pass-network-info-item">
            <span className="wallet-pass-network-info-label">TPS</span>
            <span className="wallet-pass-network-info-value">{tpsValue}</span>
          </div>
          <div className="wallet-pass-network-info-divider" aria-hidden="true" />
          <div className="wallet-pass-network-info-item">
            <span className="wallet-pass-network-info-label">Taxa</span>
            <span className="wallet-pass-network-info-value">
              {averageFeeValue}
            </span>
          </div>
          <div className="wallet-pass-network-info-divider" aria-hidden="true" />
          <div className="wallet-pass-network-info-item">
            <span className="wallet-pass-network-info-label">Rede</span>
            <span className="wallet-pass-network-info-value network">{networkLabel}</span>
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
                network === WalletAdapterNetwork.Mainnet
                  ? WalletAdapterNetwork.Devnet
                  : WalletAdapterNetwork.Mainnet,
              )
            }
            className="wallet-pass-network-toggle"
            aria-label="Alternar rede"
            aria-pressed={network === WalletAdapterNetwork.Mainnet}
          >
            <RotateCw size={10} strokeWidth={2} aria-hidden="true" />
            {network === WalletAdapterNetwork.Mainnet ? "MAINNET" : "DEVNET"}
          </button>
        </div>
      </footer>
    </div>
  );
}