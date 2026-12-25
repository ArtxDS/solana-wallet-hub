import { ExternalLink, Send } from "lucide-react";
import { shortenAddress } from "@/lib/solana/format";

type TransferProposalCardProps = {
  to?: string;
  amountSol?: number;
  estimatedFeeSol?: number;
  network?: string;
};

export function TransferProposalCard(props: TransferProposalCardProps = {}) {
  const {
    to = "",
    amountSol = 0,
    estimatedFeeSol = 0.008,
    network = "devnet",
  } = props;
  const total = amountSol + estimatedFeeSol;
  const isMainnet = network === "mainnet-beta";

  return (
    <div className="relative rounded-2xl border border-white/10 bg-gradient-to-br from-white/[0.06] via-white/[0.03] to-white/[0.02] p-4 text-white">
      {/* Accent bar */}
      <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-purple-500/60 to-emerald-500/60 rounded-t-2xl" />
      
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <span className="grid h-7 w-7 place-items-center rounded-xl bg-white/10 border border-white/10">
            <Send size={14} className="text-white/80" aria-hidden="true" />
          </span>
          <span className="font-medium text-sm text-white/90">Transferir SOL</span>
        </div>
        <span className={`text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full ${
          isMainnet 
            ? "bg-amber-500/20 text-amber-400 border border-amber-500/30" 
            : "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
        }`}>
          {isMainnet ? "Mainnet" : "Devnet"}
        </span>
      </div>

      {/* Amount - Primary focus */}
      <div className="mb-4">
        <div className="flex items-baseline gap-1.5 mb-1">
          <span className="text-3xl font-bold tracking-tight leading-none">{amountSol.toFixed(6)}</span>
          <span className="text-white/50 text-sm self-end mb-0.5">SOL</span>
        </div>
        <div className="flex items-center gap-2 text-xs text-white/40">
          <span className="font-mono text-white/60">{shortenAddress(to, 4, "…")}</span>
          <ExternalLink size={10} className="text-white/30 hover:text-white/50 transition-colors" aria-hidden="true" />
        </div>
      </div>

      {/* Divider */}
      <div className="h-px bg-gradient-to-r from-transparent via-white/10 to-transparent my-3" />

      {/* Fee + Total row */}
      <div className="flex items-center justify-between text-sm">
        <div className="flex items-center gap-2 text-white/50">
          <span>Taxa estimada</span>
          <span className="font-mono text-white/70">{estimatedFeeSol.toFixed(6)} SOL</span>
        </div>
        <div className="flex items-center gap-2 font-semibold text-white">
          <span>Total</span>
          <span className="font-mono text-lg">{total.toFixed(6)} SOL</span>
        </div>
      </div>
    </div>
  );
}
