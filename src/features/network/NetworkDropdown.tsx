"use client";

import { useSolanaNetwork } from "@/providers/SolanaProvider";
import {
  NETWORK_LABELS,
  type SolanaNetwork,
} from "@/lib/solana/config";
import { WalletAdapterNetwork } from "@solana/wallet-adapter-base";
import { Check, ChevronDown } from "lucide-react";
import { useEffect, useRef, useState } from "react";

const networkOptions: SolanaNetwork[] = [
  WalletAdapterNetwork.Devnet,
  WalletAdapterNetwork.Mainnet,
];

export function NetworkDropdown() {
  const { network, setNetwork } = useSolanaNetwork();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Rede selecionada: ${NETWORK_LABELS[network]}`}
        onClick={() => setOpen((current) => !current)}
        className="network-dropdown-trigger flex h-8 w-auto items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-2.5 text-left text-[11px] text-strong shadow-sm transition-colors backdrop-blur-md min-[640px]:hover:border-white/20 min-[640px]:hover:bg-white/10 active:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/20 min-[640px]:h-9 min-[640px]:w-[120px] min-[640px]:px-2.5 min-[640px]:text-[13px] min-[900px]:h-10 min-[900px]:w-[132px] min-[900px]:px-3"
      >
        <span
          className="h-2.5 w-2.5 shrink-0 rounded-full bg-positive max-[639px]:shadow-[0_0_8px_rgba(20,241,149,0.85)]"
          aria-hidden="true"
        />
        <span className="min-w-0 flex-1 truncate font-medium">
          {NETWORK_LABELS[network]}
        </span>
        <ChevronDown
          size={17}
          strokeWidth={2.5}
          className={`network-dropdown-chevron shrink-0 text-muted transition-transform ${open ? "rotate-180" : ""}`}
          aria-hidden="true"
        />
      </button>

      {open ? (
        <div
          role="menu"
          aria-label="Redes Solana"
          className="network-dropdown-menu absolute right-0 top-[calc(100%+0.55rem)] z-[60] w-max min-w-full rounded-2xl border border-white/10 bg-[#11141c]/95 p-1.5 shadow-xl backdrop-blur-xl"
        >
          {networkOptions.map((option) => {
            const selected = option === network;

            return (
              <button
                key={option}
                type="button"
                role="menuitemradio"
                aria-checked={selected}
                onClick={() => {
                  setNetwork(option);
                  setOpen(false);
                  triggerRef.current?.focus();
                }}
                className={`flex min-h-10 w-full items-center gap-2.5 rounded-xl px-3 text-left text-sm transition-colors ${
                  selected
                    ? "bg-white/10 text-strong"
                    : "text-muted min-[640px]:hover:bg-white/5 min-[640px]:hover:text-strong"
                }`}
              >
                <span
                  className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                    selected ? "bg-positive" : "bg-muted"
                  }`}
                  aria-hidden="true"
                />
                <span className="flex-1 whitespace-nowrap">{NETWORK_LABELS[option]}</span>
                {selected ? (
                  <Check
                    size={15}
                    className="shrink-0 text-positive"
                    aria-hidden="true"
                  />
                ) : null}
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
