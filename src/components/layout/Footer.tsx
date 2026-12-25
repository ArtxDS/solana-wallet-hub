"use client";

import { useSolanaNetwork } from "@/providers/SolanaProvider";
import { useSolNetworkMetrics } from "@/hooks/useSolNetworkMetrics";
import { WalletAdapterNetwork } from "@solana/wallet-adapter-base";
import { Globe, Moon, RefreshCw } from "lucide-react";
import { useSyncExternalStore } from "react";

export function Footer() {
  const { network, networkLabel, setNetwork } = useSolanaNetwork();
  const { tps, slotTimeMs, avgFeeSol, isLoading } = useSolNetworkMetrics();
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );

  const toggleNetwork = () => {
    const nextNetwork =
      network === WalletAdapterNetwork.Mainnet
        ? WalletAdapterNetwork.Devnet
        : WalletAdapterNetwork.Mainnet;
    setNetwork(nextNetwork);
  };

  const formatTPS = (value: number | null) => {
    if (value === null) return "—";
    return value >= 1000 ? `${(value / 1000).toFixed(1)}k` : Math.round(value).toString();
  };

  const formatFee = (value: number | null) => {
    if (value === null) return "—";
    return `${value.toFixed(6)} SOL`;
  };

  const formatBlockTime = (value: number | null) => {
    if (value === null) return "—";
    return `${value.toFixed(0)}ms`;
  };

  if (!mounted) {
    return null;
  }

  return (
    <footer className="footer fixed bottom-0 left-0 right-0 z-40 border-t border-white/10 bg-background/80 backdrop-blur-sm transition-colors duration-300 max-[639px]:hidden">
      <div className="mx-auto flex h-10 w-full max-w-310 items-center justify-between px-4 min-[640px]:h-11 min-[640px]:px-5 lg:px-8">
        <div
          data-tour="metrics"
          className="flex items-center gap-4 text-[10px] min-[640px]:gap-5 min-[640px]:text-[11px]"
        >
          <div className="flex items-center gap-2 text-muted">
            <span className="font-medium tracking-[0.08em] uppercase">TPS</span>
            <span className="text-foreground font-mono tabular-nums">{isLoading ? "—" : formatTPS(tps)}</span>
          </div>
          <span className="hidden min-[640px]:inline-block w-px h-4 bg-white/10" aria-hidden="true" />
          <div className="flex items-center gap-2 text-muted">
            <span className="font-medium tracking-[0.08em] uppercase">Min Fee</span>
            <span className="text-foreground font-mono tabular-nums">{isLoading ? "—" : formatFee(avgFeeSol)}</span>
          </div>
          <span className="hidden min-[640px]:inline-block w-px h-4 bg-white/10" aria-hidden="true" />
          <div className="flex items-center gap-2 text-muted">
            <span className="font-medium tracking-[0.08em] uppercase">Block time</span>
            <span className="text-foreground font-mono tabular-nums">{isLoading ? "—" : formatBlockTime(slotTimeMs)}</span>
          </div>
        </div>

        <div className="flex items-center gap-3 min-[640px]:gap-4">
          <button
            type="button"
            onClick={toggleNetwork}
            data-tour="network"
            className="network-footer-toggle flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-2.5 py-1.5 text-[10px] text-muted transition-colors hover:border-white/20 hover:bg-white/10 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/20 min-[640px]:px-3 min-[640px]:py-1.5 min-[640px]:text-[11px]"
            aria-label={`Rede atual: ${networkLabel}. Clique para alternar.`}
          >
            <Globe size={12} className="shrink-0 text-positive" aria-hidden="true" />
            <span className="font-medium tracking-[0.08em] uppercase min-[640px]:hidden">RPC</span>
            <span className="hidden min-[640px]:inline">RPC Connected:</span>
            <span className="font-bold text-foreground">{networkLabel}</span>
            <RefreshCw size={10} className="shrink-0 text-muted" aria-hidden="true" />
          </button>

          <span
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/5 text-muted min-[640px]:h-9 min-[640px]:w-9"
            aria-hidden="true"
          >
            <Moon size={16} strokeWidth={2.5} />
          </span>
        </div>
      </div>
    </footer>
  );
}