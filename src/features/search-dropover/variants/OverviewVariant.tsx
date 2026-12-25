"use client";

import { useSolanaNetwork } from "@/providers/SolanaProvider";
import { useSolPrice } from "@/hooks/useSolPrice";
import { useSolPriceHistory } from "@/hooks/useSolPriceHistory";
import { useSolNetworkMetrics } from "@/hooks/useSolNetworkMetrics";
import { useTransactionHistory } from "@/hooks/useTransactionHistory";
import { useWallet } from "@solana/wallet-adapter-react";
import { Badge } from "@artxds/widget-kit";
import {
  Activity,
  ArrowDownLeft,
  ArrowUpRight,
  Clock3,
  Coins,
  History,
  Search,
  TriangleAlert,
  Wallet,
} from "lucide-react";
import { useState } from "react";
import { EmptyHint, SkeletonBlock } from "../components/DropoverUI";
import { PriceSparkline } from "../components/PriceSparkline";
import { shortenAddress } from "@/lib/solana/format";
import { relativeTime, walletDeltaLamports } from "@/lib/solana/activity";

const PERIODS = ["1D", "7D", "30D", "1A"] as const;
type Period = (typeof PERIODS)[number];

function formatPrice(priceUsd: number | null) {
  if (priceUsd === null) return null;

  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(priceUsd);
}

function formatChange(change: number | null) {
  if (change === null) return null;
  const sign = change >= 0 ? "+" : "";
  return `${sign}${change.toFixed(2)}%`;
}

function formatTps(value: number | null) {
  if (value === null) return "—";
  return new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 0 }).format(
    value,
  );
}

function formatSlotTime(value: number | null) {
  if (value === null) return "—";
  return `${value.toFixed(0)} ms`;
}

function formatFee(value: number | null) {
  if (value === null) return "—";
  return `${value.toLocaleString("pt-BR", { maximumFractionDigits: 6 })} SOL`;
}

export function OverviewVariant() {
  const { networkLabel } = useSolanaNetwork();
  const { priceUsd, change24h, isLoading: priceLoading } = useSolPrice();
  const [period, setPeriod] = useState<Period>("1D");
  const { points, isLoading: historyLoading } = useSolPriceHistory(period);
  const metrics = useSolNetworkMetrics();
  const { publicKey } = useWallet();
  const address = publicKey?.toBase58();
  const { history, isLoading: txLoading, error: txError } =
    useTransactionHistory(address ?? undefined);

  const formattedPrice = formatPrice(priceUsd);
  const formattedChange = formatChange(change24h);
  const isPositive = (change24h ?? 0) >= 0;

  const recentTransactions = history.slice(0, 3);

  let historyFallback: React.ReactNode = null;
  if (!address) {
    historyFallback = (
      <EmptyHint icon={Wallet}>
        Conecte sua carteira para ver as transferências recentes aqui.
      </EmptyHint>
    );
  } else if (txLoading) {
    historyFallback = (
      <div className="sd-list">
        {[0, 1, 2].map((row) => (
          <div key={row} className="sd-transfer-row">
            <SkeletonBlock className="h-8 w-8" rounded="rounded-full" />
            <span className="sd-transfer-copy">
              <SkeletonBlock className="h-3 w-36" />
              <SkeletonBlock className="h-2.5 w-24" />
            </span>
            <SkeletonBlock className="h-3 w-16" />
          </div>
        ))}
      </div>
    );
  } else if (txError) {
    historyFallback = (
      <EmptyHint icon={TriangleAlert}>
        Não foi possível carregar as transações desta carteira.
      </EmptyHint>
    );
  } else if (recentTransactions.length === 0) {
    historyFallback = (
      <EmptyHint icon={History}>
        Nenhuma transação encontrada para esta carteira.
      </EmptyHint>
    );
  }

  return (
    <div className="sd-variant max-sm:mt-4">
      <div className="sd-overview-intro max-sm:px-1">
        <div>
          <span className="sd-kicker max-sm:hidden">Visão geral da rede</span>
          <h2 className="sd-title">Mercado e atividade Solana</h2>
          <p className="sd-muted">
          Preços ao vivo, dados da rede e atividade recente.
          </p>
        </div>
        <Badge tone="purple" dot>
          {networkLabel}
        </Badge>
      </div>

      <section className="sd-price-card" aria-label="Cotação do SOL">
        <div className="sd-price-head">
          <div>
            <span className="sd-label">SOL / USD</span>
            <div className="sd-price-value">
              {priceLoading && formattedPrice === null ? (
                <SkeletonBlock className="h-7 w-32" />
              ) : (
                (formattedPrice ?? "—")
              )}
            </div>
            <span className="sd-price-caption">
              {formattedChange ? (
                <span
                  className={
                    isPositive ? "sd-change sd-change--up" : "sd-change sd-change--down"
                  }
                >
                  {formattedChange} (24h)
                </span>
              ) : (
                "Variação 24h indisponível"
              )}
            </span>
          </div>

          <div
            className="sd-periods"
            role="group"
            aria-label="Período do gráfico"
          >
            {PERIODS.map((option) => (
              <button
                key={option}
                type="button"
                className="sd-period"
                aria-pressed={period === option}
                onClick={() => setPeriod(option)}
              >
                {option}
              </button>
            ))}
          </div>
        </div>

        <PriceSparkline
          points={points}
          period={period}
          isLoading={historyLoading}
        />

        <div className="sd-price-metrics">
          <div>
            <span className="sd-metric-icon">
              <Activity size={14} aria-hidden="true" />
            </span>
            <span className="sd-metric-label">TPS atual</span>
            <strong>
              {metrics.isLoading ? (
                <SkeletonBlock className="h-[14px] w-14" />
              ) : (
                formatTps(metrics.tps)
              )}
            </strong>
          </div>
          <div>
            <span className="sd-metric-icon">
              <Coins size={14} aria-hidden="true" />
            </span>
            <span className="sd-metric-label">Taxa mínima</span>
            <strong>
              {metrics.isLoading ? (
                <SkeletonBlock className="h-[14px] w-16" />
              ) : (
                formatFee(metrics.avgFeeSol)
              )}
            </strong>
          </div>
          <div>
            <span className="sd-metric-icon">
              <Clock3 size={14} aria-hidden="true" />
            </span>
            <span className="sd-metric-label">Tempo de bloco</span>
            <strong>
              {metrics.isLoading ? (
                <SkeletonBlock className="h-[14px] w-14" />
              ) : (
                formatSlotTime(metrics.slotTimeMs)
              )}
            </strong>
          </div>
        </div>
      </section>

      <section className="sd-overview-history" aria-label="Histórico da carteira">
        <div className="sd-section-head">
          <h3>Últimas transações da carteira</h3>
          <span>3</span>
        </div>

        {historyFallback ?? (address && (
          <div className="sd-list">
            {recentTransactions.map((item) => {
              const delta = walletDeltaLamports(item.details, address);
              const received = (delta ?? 0) >= 0;
              const amount =
                delta === null
                  ? "—"
                  : `${received ? "+" : "-"}${(Math.abs(delta) / 1_000_000_000).toLocaleString(
                      "pt-BR",
                      { maximumFractionDigits: 4 },
                    )} SOL`;
              const counterparty = item.details?.transaction?.message?.accountKeys
                ?.map((key) =>
                  typeof key === "string"
                    ? key
                    : (key as { pubkey?: { toBase58?: () => string } })?.pubkey
                        ?.toBase58?.() ?? "",
                )
                .find((key) => key && key !== address);

              return (
                <div key={item.signature} className="sd-transfer-row">
                  <span
                    className={`sd-transfer-icon ${
                      received
                        ? "sd-transfer-icon--in"
                        : "sd-transfer-icon--out"
                    }`}
                    aria-hidden="true"
                  >
                    {received ? (
                      <ArrowDownLeft size={14} />
                    ) : (
                      <ArrowUpRight size={14} />
                    )}
                  </span>
                  <span className="sd-transfer-copy">
                    <span className="sd-transfer-title">
                      {received ? "Recebido" : "Enviado"}
                    </span>
                    <span className="sd-transfer-meta">
                      {counterparty
                        ? shortenAddress(counterparty, 4)
                        : "—"}{" "}
                      · {relativeTime(item.blockTime)}
                    </span>
                  </span>
                  <span className="sd-transfer-values">
                    <strong
                      className={
                        received ? "sd-amount-in" : "sd-amount-out"
                      }
                    >
                      {amount}
                    </strong>
                    <Badge
                      tone={
                        item.status === "success" ||
                        item.status === "confirmed"
                          ? "green"
                          : "red"
                      }
                      dot
                    >
                      {item.status === "success" || item.status === "confirmed"
                        ? "Confirmada"
                        : "Falha"}
                    </Badge>
                  </span>
                </div>
              );
            })}
          </div>
        ))}
      </section>

      <div className="sd-overview-hints" aria-label="Buscas suportadas">
        <span>
          <Wallet size={13} aria-hidden="true" />
          Carteira
        </span>
        <span>
          <Activity size={13} aria-hidden="true" />
          Transação
        </span>
        <span>
          <Search size={13} aria-hidden="true" />
          Programa ou NFT
        </span>
      </div>
    </div>
  );
}
