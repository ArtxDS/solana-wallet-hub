"use client";

import type { PricePoint } from "@/lib/sol-price";
import { ArrowDownRight, ArrowUpRight, Check, Copy, Wallet } from "lucide-react";
import { useId, useMemo, type ReactNode } from "react";
import type { PriceTrend } from "./hooks/useWalletPass";

const SPARK_WIDTH = 100;
const SPARK_HEIGHT = 34;
const SPARK_PADDING_Y = 4;

function buildSparkline(points: PricePoint[]) {
  if (points.length < 2) return null;

  const prices = points.map((point) => point.price);
  const min = Math.min(...prices);
  const range = Math.max(...prices) - min || 1;

  const line = points
    .map((point, index) => {
      const x = 1 + (index / (points.length - 1)) * (SPARK_WIDTH - 2);
      const y =
        SPARK_HEIGHT -
        SPARK_PADDING_Y -
        ((point.price - min) / range) * (SPARK_HEIGHT - SPARK_PADDING_Y * 2);
      return `${index === 0 ? "M" : "L"} ${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(" ");

  return {
    line,
    area: `${line} L ${SPARK_WIDTH - 1} ${SPARK_HEIGHT} L 1 ${SPARK_HEIGHT} Z`,
  };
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

export function PassSparkline({
  points,
  trend,
}: {
  points: PricePoint[];
  trend: PriceTrend;
}) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const lineId = `wallet-pass-line-${uid}`;
  const areaId = `wallet-pass-area-${uid}`;
  const chart = useMemo(() => buildSparkline(points), [points]);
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
          <stop offset="0%" style={{ stopColor: "var(--pass-chart-start)" }} />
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

export function PassChangeBadge({
  change,
  trend,
  loading,
  className = "",
}: {
  change: number | null;
  trend: PriceTrend;
  loading: boolean;
  className?: string;
}) {
  if (loading) {
    return (
      <span
        className={`wallet-pass-skeleton wallet-pass-change-skeleton ${className}`}
        aria-hidden="true"
      />
    );
  }
  if (change === null) {
    return (
      <span
        className={`wallet-pass-change wallet-pass-change--neutral ${className}`}
      >
        24h
      </span>
    );
  }

  const Arrow = trend === "up" ? ArrowUpRight : ArrowDownRight;
  return (
    <span
      className={`wallet-pass-change wallet-pass-change--${trend} ${className}`}
    >
      <Arrow size={11} strokeWidth={2.5} aria-hidden="true" />
      {formatChange(change)}
    </span>
  );
}

export function PassCopyButton({
  copied,
  onCopy,
}: {
  copied: boolean;
  onCopy: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onCopy}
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
  );
}

export function PassStatus() {
  return (
    <span className="wallet-pass-status">
      <span className="wallet-pass-status-dot" aria-hidden="true" />
      Conectada
    </span>
  );
}

export function PassIdentity({
  walletName,
  walletIcon,
  address,
  shortAddress,
  copied,
  onCopy,
  children,
}: {
  walletName: string;
  walletIcon?: string;
  address: string;
  shortAddress: string;
  copied: boolean;
  onCopy: () => void;
  children?: ReactNode;
}) {
  return (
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
          <PassCopyButton copied={copied} onCopy={onCopy} />
        </div>
      </div>
      {children}
    </div>
  );
}

export function PassBalanceAmount({
  loading,
  formattedBalance,
  skeletonClassName = "",
}: {
  loading: boolean;
  formattedBalance: string;
  skeletonClassName?: string;
}) {
  if (loading) {
    return (
      <span
        className={`wallet-pass-skeleton wallet-pass-balance-skeleton ${skeletonClassName}`}
        aria-hidden="true"
      />
    );
  }
  return (
    <>
      <strong className="wallet-pass-balance-amount">{formattedBalance}</strong>
      <span className="wallet-pass-balance-unit">SOL</span>
    </>
  );
}
