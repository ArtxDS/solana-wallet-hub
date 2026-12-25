"use client";

import { useSolanaNetwork } from "@/providers/SolanaProvider";
import { useSolPrice } from "@/hooks/useSolPrice";
import { useSolanaBalance } from "@/hooks/useSolanaBalance";
import { useTransactionHistory } from "@/hooks/useTransactionHistory";
import { isValidSolanaAddress } from "@/lib/solana/validation";
import { shortenAddress, formatSolAmount, formatTokenAmount, formatUsdValue } from "@/lib/solana/format";
import { relativeTime, walletDeltaLamports } from "@/lib/solana/activity";
import { useWalletAssets, type WalletAsset } from "@/hooks/useWalletAssets";
import { useEffect } from "react";
import { Badge } from "@artxds/widget-kit";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Coins,
  TriangleAlert,
  Wallet,
} from "lucide-react";
import {
  AddressDisplay,
  DropoverSection,
  EmptyHint,
  InspectorHeader,
  NetworkBadge,
  SkeletonBlock,
  VariantIcon,
} from "../components/DropoverUI";
import type { DropoverVariantProps } from "../types";

function formatTokenUsdValue(asset: WalletAsset): string {
  if (asset.valueUsd !== null) {
    return formatUsdValue(asset.valueUsd);
  }
  if (asset.priceUsd !== null) {
    return formatUsdValue(asset.amount * asset.priceUsd);
  }
  return "—";
}

export function WalletVariant({ query, onBack, onReady }: DropoverVariantProps) {
  const { network } = useSolanaNetwork();
  const { priceUsd } = useSolPrice();
  const address = query.trim();
  const valid = isValidSolanaAddress(address);

  const { balance, isLoading: balanceLoading, error: balanceError } =
    useSolanaBalance(valid ? address : undefined);
  const {
    history,
    isLoading: historyLoading,
    error: historyError,
  } = useTransactionHistory(valid ? address : undefined);

  const {
    data: assetsData,
    isLoading: assetsLoading,
    isError: assetsError,
  } = useWalletAssets(address, network, { enabled: valid });

  const recent = history.slice(0, 4);

  useEffect(() => {
    if (!balanceLoading && !historyLoading && !assetsLoading) {
      onReady?.();
    }
  }, [balanceLoading, historyLoading, assetsLoading, onReady]);

  const solUsd =
    balance !== null && priceUsd !== null
      ? balance * priceUsd
      : null;

  let balanceFallback: React.ReactNode = null;
  if (balanceLoading) {
    balanceFallback = <SkeletonBlock className="h-7 w-32" />;
  } else if (balanceError) {
    balanceFallback = <span className="sd-muted">Saldo indisponível</span>;
  }

  let assetsFallback: React.ReactNode = null;
  if (assetsLoading) {
    assetsFallback = (
      <div className="sd-list">
        {[0, 1, 2].map((row) => (
          <div key={row} className="sd-token-row">
            <SkeletonBlock className="h-7 w-7" rounded="rounded-full" />
            <span className="sd-token-name">
              <SkeletonBlock className="h-3 w-20" />
              <SkeletonBlock className="h-2.5 w-14" />
            </span>
            <span className="sd-token-values">
              <SkeletonBlock className="h-3 w-20" />
              <SkeletonBlock className="h-2.5 w-12" />
            </span>
          </div>
        ))}
      </div>
    );
  } else if (assetsError) {
    assetsFallback = (
      <EmptyHint icon={Coins}>
        Não foi possível carregar os tokens desta carteira.
      </EmptyHint>
    );
  } else if (!assetsData || assetsData.length === 0) {
    assetsFallback = (
      <EmptyHint icon={Coins}>
        Nenhum token SPL encontrado para esta carteira.
      </EmptyHint>
    );
  }

  let historyFallback: React.ReactNode = null;
  if (!valid) {
    historyFallback = <EmptyHint icon={Wallet}>Endereço inválido.</EmptyHint>;
  } else if (historyLoading) {
    historyFallback = (
      <div className="sd-list">
        {[0, 1, 2, 3].map((row) => (
          <div key={row} className="sd-transfer-row">
            <SkeletonBlock className="h-8 w-8" rounded="rounded-full" />
            <span className="sd-transfer-copy">
              <SkeletonBlock className="h-3 w-32" />
              <SkeletonBlock className="h-2.5 w-24" />
            </span>
            <SkeletonBlock className="h-3 w-16" />
          </div>
        ))}
      </div>
    );
  } else if (historyError) {
    historyFallback = (
      <EmptyHint icon={TriangleAlert}>
        Não foi possível carregar as transações desta carteira.
      </EmptyHint>
    );
  } else if (recent.length === 0) {
    historyFallback = (
      <EmptyHint icon={Wallet}>
        Nenhuma transação encontrada para esta carteira.
      </EmptyHint>
    );
  }

  return (
    <div className="sd-variant">
      <InspectorHeader
        onBack={onBack}
        typeLabel="Conta de usuário"
        badges={<NetworkBadge />}
      />

      <div className="sd-wallet-summary">
        <div className="sd-wallet-summary-identity">
          <VariantIcon icon={Wallet} />
          <div className="sd-identity-copy">
            <span className="sd-label">Carteira consultada</span>
            <AddressDisplay address={address} />
          </div>
        </div>
        <div className="sd-wallet-summary-balance">
          <span className="sd-label">Saldo em SOL</span>
          {balanceFallback ?? (
            <strong className="sd-balance-value">
              {balance === null
                ? "— SOL"
                : `${formatSolAmount(balance)} SOL`}
            </strong>
          )}
          <span className="sd-muted">
            {solUsd === null
              ? "Conversão em dólar indisponível"
              : `≈ ${formatUsdValue(solUsd)}`}
          </span>
        </div>
      </div>

      <DropoverSection title="Tokens" meta={assetsData ? `${assetsData.length}` : "SPL"}>
        {assetsFallback ?? (assetsData && (
          <div className="sd-list sd-token-list-scroll">
            {assetsData.map((asset) => (
              <div key={asset.mint} className="sd-token-row">
                <span className="sd-token-icon sd-token-icon--blue">
                  <span className="sd-token-icon-fallback">
                    {(asset.symbol || "?").slice(0, 1)}
                  </span>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={
                      asset.image ||
                      `https://cdn.jsdelivr.net/gh/solana-labs/token-list@main/assets/mainnet/${asset.mint}/logo.png`
                    }
                    alt=""
                    className="sd-token-icon-img"
                    onError={(event) => {
                      event.currentTarget.remove();
                    }}
                  />
                </span>
                <span className="sd-token-name">
                  <strong>{asset.symbol || asset.name}</strong>
                  <small>{asset.name}</small>
                </span>
                <span className="sd-token-values">
                  <strong>
                    {formatTokenAmount(asset.amount, asset.decimals)}
                  </strong>
                  <small>{formatTokenUsdValue(asset)}</small>
                </span>
              </div>
            ))}
          </div>
        ))}
      </DropoverSection>

      <DropoverSection title="Últimas transferências" meta="4" className="sd-wallet-transfers-section">
        {historyFallback ?? (
          <div className="sd-list sd-wallet-transfers-scroll">
            {recent.map((item) => {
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
        )}
      </DropoverSection>
    </div>
  );
}
