"use client";

import { useSolPrice } from "@/hooks/useSolPrice";
import {
  useSolPriceHistory,
  type PricePoint,
} from "@/hooks/useSolPriceHistory";
import { formatSolAmount, shortenAddress } from "@/lib/solana/format";
import { useSolanaNetwork } from "@/providers/SolanaProvider";
import { useToast } from "@artxds/widget-kit";
import {
  ArrowDownLeft,
  ArrowDownRight,
  ArrowUpRight,
  Check,
  Copy,
  ExternalLink,
  Lock,
  Wallet,
} from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { SolanaQR } from "./SolanaQR";
import { WalletDisconnectSlider } from "./WalletDisconnectSlider";
import { ReceiveModal } from "./ReceiveModal";

const SPARK_WIDTH = 100;
const SPARK_HEIGHT = 34;
const CHART_QR_ROTATE_MS = 10_000;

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
          <stop offset="0%" style={{ stopColor: endColor, stopOpacity: 0.25 }} />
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
          d="M2 24 C 16 22, 30 12, 48 18 S 82 26, 98 14"
          fill="none"
          stroke="rgba(157, 148, 178, 0.4)"
          strokeWidth="1.5"
          strokeDasharray="3 4"
          strokeLinecap="round"
        />
      )}
    </svg>
  );
}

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

export function WalletIdentityPass({
  walletName,
  walletIcon,
  address,
  balance,
  balanceLoading,
  isDisconnecting,
  onSend,
  onDisconnect,
}: WalletIdentityPassProps) {
  const { networkLabel } = useSolanaNetwork();
  const { showToast } = useToast();
  const { points, isLoading: historyLoading } = useSolPriceHistory("1D");
  const { change24h } = useSolPrice();

  const [receiveModalOpen, setReceiveModalOpen] = useState(false);
  const [showQrThumb, setShowQrThumb] = useState(false);
  const [copied, setCopied] = useState(false);
  const copyTimeoutRef = useRef<number | null>(null);
  const cardRef = useRef<HTMLElement | null>(null);

  useEffect(
    () => () => {
      if (copyTimeoutRef.current !== null) {
        window.clearTimeout(copyTimeoutRef.current);
      }
    },
    [],
  );

  useEffect(() => {
    if (receiveModalOpen) return;

    const interval = window.setInterval(() => {
      setShowQrThumb((visible) => !visible);
    }, CHART_QR_ROTATE_MS);

    return () => window.clearInterval(interval);
  }, [receiveModalOpen]);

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

  const handleSendTab = () => {
    onSend();
  };

  const handleReceiveTab = () => {
    setShowQrThumb(false);
    setReceiveModalOpen(true);
  };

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

  const handleQuickDisconnect = async () => {
    await onDisconnect();
  };

  let changeBadge: React.ReactNode;
  if (change !== null && !historyLoading) {
    changeBadge = (
      <span className={`wallet-pass-change wallet-pass-change--${trend}`}>
        {trend === "up" ? (
          <ArrowUpRight size={11} strokeWidth={2.5} aria-hidden="true" />
        ) : (
          <ArrowDownRight size={11} strokeWidth={2.5} aria-hidden="true" />
        )}
        {formatChange(change)}
      </span>
    );
  } else if (historyLoading) {
    changeBadge = (
      <span
        className="wallet-pass-skeleton wallet-pass-change-skeleton"
        aria-hidden="true"
      />
    );
  } else {
    changeBadge = (
      <span className="wallet-pass-change wallet-pass-change--neutral">
        24h
      </span>
    );
  }

  return (
    <article
      ref={cardRef}
      className="wallet-pass-card"
      aria-label={`Credencial da carteira ${walletName}`}
    >
        <header className="wallet-pass-head">
          <span className="wallet-pass-kicker">Solana Identity</span>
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
                  size={24}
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
                  <Check size={11} strokeWidth={2.6} aria-hidden="true" />
                ) : (
                  <Copy size={11} strokeWidth={2.2} aria-hidden="true" />
                )}
              </button>
            </div>
          </div>
        </div>

        <div className="wallet-pass-divider" aria-hidden="true" />

        <div className="wallet-pass-balance">
          <div>
            <span className="wallet-pass-balance-label">Saldo disponível</span>
            <span className="wallet-pass-balance-value">
              {balanceLoading && balance === null ? (
                <span
                  className="wallet-pass-skeleton wallet-pass-balance-skeleton"
                  aria-hidden="true"
                />
              ) : (
                <>
                  <strong className="wallet-pass-balance-amount">
                    {formattedBalance}
                  </strong>
                  <span className="wallet-pass-balance-unit">SOL</span>
                </>
              )}
            </span>
          </div>

          <div
            className="wallet-pass-balance-chart"
            data-show-qr={showQrThumb}
          >
            <div
              className="wallet-pass-chart-layer"
              aria-hidden={showQrThumb}
            >
              {changeBadge}
              <PassSparkline
                points={points}
                loading={historyLoading}
                trend={trend}
              />
            </div>
            <div
              className="wallet-pass-qr-layer"
              aria-hidden={!showQrThumb}
            >
              <span className="wallet-pass-qr-thumb">
                <SolanaQR address={address} size={60} />
              </span>
            </div>
          </div>
        </div>

        <div className="wallet-pass-actions" role="group" aria-label="Ações da carteira">
          <button
            type="button"
            onClick={handleSendTab}
            className="wallet-pass-action wallet-pass-action--send"
          >
            <ArrowUpRight size={15} strokeWidth={2.4} aria-hidden="true" />
            Enviar
          </button>
          <button
            type="button"
            onClick={handleReceiveTab}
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
            onClick={handleQuickDisconnect}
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