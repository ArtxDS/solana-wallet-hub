"use client";

import { useSolPrice } from "@/hooks/useSolPrice";
import { useSolPriceHistory } from "@/hooks/useSolPriceHistory";
import { formatSolAmount, shortenAddress } from "@/lib/solana/format";
import { useToast } from "@artxds/widget-kit";
import { useEffect, useMemo, useRef, useState } from "react";

const COPIED_FEEDBACK_MS = 1_600;

export type PriceTrend = "up" | "down";

export type WalletPassProps = {
  walletName: string;
  walletIcon?: string;
  address: string;
  balance: number | null;
  balanceLoading: boolean;
  isDisconnecting: boolean;
  onSend: () => void;
  onDisconnect: () => Promise<void> | void;
};

export function useWalletPass({
  address,
  balance,
}: Pick<WalletPassProps, "address" | "balance">) {
  const { showToast } = useToast();
  const { points, isLoading: historyLoading } = useSolPriceHistory("1D");
  const { change24h, priceUsd } = useSolPrice();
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
    const first = points[0]?.price;
    const last = points.at(-1)?.price;
    if (points.length >= 2 && first && last !== undefined) {
      return ((last - first) / first) * 100;
    }
    return change24h;
  }, [change24h, points]);

  const trend: PriceTrend = change !== null && change < 0 ? "down" : "up";
  const decimals = balance !== null && balance > 0 && balance < 0.001 ? 6 : 4;

  const copyAddress = async () => {
    try {
      await navigator.clipboard.writeText(address);
      setCopied(true);
      if (copyTimeoutRef.current !== null) {
        window.clearTimeout(copyTimeoutRef.current);
      }
      copyTimeoutRef.current = window.setTimeout(
        () => setCopied(false),
        COPIED_FEEDBACK_MS,
      );
      showToast({
        variant: "success",
        title: "Endereço copiado",
        description:
          "O endereço da carteira foi copiado para a área de transferência.",
      });
    } catch {
      showToast({
        variant: "error",
        title: "Não foi possível copiar",
        description: "Copie o endereço manualmente.",
      });
    }
  };

  return {
    points,
    historyLoading,
    priceUsd,
    change,
    trend,
    shortAddress: shortenAddress(address, 4, "…"),
    formattedBalance:
      balance === null ? "—" : formatSolAmount(balance, decimals),
    copied,
    copyAddress,
  };
}
