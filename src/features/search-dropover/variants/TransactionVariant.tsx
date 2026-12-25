"use client";

import { useConnection } from "@solana/wallet-adapter-react";
import { useSolanaNetwork } from "@/providers/SolanaProvider";
import { shortenAddress } from "@/lib/solana/format";
import { MAX_SUPPORTED_TRANSACTION_VERSION } from "@/lib/solana/transactions";
import { useQuery } from "@tanstack/react-query";
import { PublicKey } from "@solana/web3.js";
import { Badge } from "@artxds/widget-kit";
import { useEffect } from "react";
import {
  FileSignature,
  ArrowRight,
  ArrowUpRight,
  ArrowDownLeft,
} from "lucide-react";
import {
  AddressDisplay,
  DropoverSection,
  EmptyHint,
  InfoRow,
  InspectorHeader,
  NetworkBadge,
  SkeletonBlock,
  VariantIcon,
} from "../components/DropoverUI";
import type { DropoverVariantProps } from "../types";

type ParsedInstruction = {
  program?: string;
  programId?: PublicKey | string;
  parsed?: {
    type?: string;
    info?: {
      source?: string;
      destination?: string;
      lamports?: number;
      amount?: string | number;
    };
  };
  accounts?: unknown[];
  data?: string;
};

type TxDetails = {
  signature: string;
  slot: number;
  blockTime: number | null;
  status: "success" | "failed";
  feeSol: number | null;
  origin: string | null;
  destination: string | null;
  amountSol: number | null;
  programLabel: string | null;
  instructions: ParsedInstruction[];
  logs: string[];
};

function relativeOrDate(blockTime: number | null) {
  if (!blockTime) return "—";
  return new Date(blockTime * 1000).toLocaleString("pt-BR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

export function TransactionVariant({ query, onBack, onReady }: DropoverVariantProps) {
  const { connection } = useConnection();
  const { network } = useSolanaNetwork();
  const signature = query.trim();

  const { data, isLoading, isError } = useQuery({
    queryKey: ["tx-inspector", network, signature],
    queryFn: async (): Promise<TxDetails | null> => {
      const tx = await connection.getParsedTransaction(signature, {
        maxSupportedTransactionVersion: MAX_SUPPORTED_TRANSACTION_VERSION,
      });
      if (!tx) return null;

      const meta = tx.meta ?? null;
      const status: "success" | "failed" = meta?.err ? "failed" : "success";
      const instructions =
        (tx.transaction.message.instructions as ParsedInstruction[]) ?? [];
      let origin: string | null = null;
      let destination: string | null = null;
      let amountSol: number | null = null;
      let programLabel: string | null = null;

      for (const ix of instructions) {
        const info = ix?.parsed?.info;
        if (info?.source && !origin) origin = info.source;
        if (info?.destination && !destination) destination = info.destination;
        if (typeof info?.lamports === "number" && amountSol === null) {
          amountSol = info.lamports / 1_000_000_000;
        }
        if (ix?.parsed?.type) {
          programLabel = `${ix.program ?? "Program"} · ${ix.parsed.type}`;
        }
      }

      if (!origin) {
        const keys = tx.transaction.message.accountKeys;
        origin =
          typeof keys?.[0] === "string"
            ? keys[0]
            : (keys?.[0] as { pubkey?: { toBase58?: () => string } })?.pubkey
                ?.toBase58?.() ?? null;
      }

      const feeLamports = meta?.fee ?? null;

      return {
        signature,
        slot: tx.slot,
        blockTime: tx.blockTime ?? null,
        status,
        feeSol: feeLamports === null ? null : feeLamports / 1_000_000_000,
        origin,
        destination,
        amountSol,
        programLabel,
        instructions,
        logs: meta?.logMessages ?? [],
      };
    },
    enabled: signature.length >= 86 && signature.length <= 90,
    staleTime: 60_000,
    retry: 1,
  });

  useEffect(() => {
    if (!isLoading) {
      onReady?.();
    }
  }, [isLoading, onReady]);

  let fallback: React.ReactNode = null;
  if (isLoading) {
    fallback = (
      <div className="sd-loading-section">
        <SkeletonBlock className="h-3 w-28" />
        {[0, 1, 2, 3].map((row) => (
          <div key={row} className="sd-loading-row">
            <SkeletonBlock className="h-8 w-8" rounded="rounded-full" />
            <span className="sd-loading-row-copy">
              <SkeletonBlock className="h-3 w-36" />
              <SkeletonBlock className="h-2.5 w-24" />
            </span>
            <SkeletonBlock className="h-3 w-16" />
          </div>
        ))}
      </div>
    );
  } else if (isError) {
    fallback = (
      <EmptyHint icon={FileSignature}>
        Não foi possível consultar esta transação.
      </EmptyHint>
    );
  } else if (!data) {
    fallback = (
      <EmptyHint icon={FileSignature}>
        Transação não encontrada na rede selecionada.
      </EmptyHint>
    );
  }

  return (
    <div className="sd-variant">
      <InspectorHeader
        onBack={onBack}
        typeLabel="Transação"
        tone="cyan"
        badges={
          <>
            {data ? (
              <Badge tone={data.status === "success" ? "green" : "red"} dot>
                {data.status === "success" ? "Confirmada" : "Falha"}
              </Badge>
            ) : (
              <Badge tone="muted" dot>
                Aguardando RPC
              </Badge>
            )}
            <NetworkBadge />
          </>
        }
      />

      {fallback ?? (data && (
        <>
          <div className="sd-identity">
            <VariantIcon icon={FileSignature} tone="green" />
            <div className="sd-identity-copy">
              <span className="sd-label">Assinatura consultada</span>
              <AddressDisplay address={data.signature} explorerType="tx" />
            </div>
          </div>

          <div className="sd-flow" aria-label="Fluxo de transferência">
            <div className="sd-flow-node">
              <span className="sd-flow-icon">
                <ArrowUpRight size={14} aria-hidden="true" />
              </span>
              <span>
                <small>Origem</small>
                {data.origin ? (
                  <code className="sd-mono">{shortenAddress(data.origin, 6)}</code>
                ) : (
                  "—"
                )}
              </span>
            </div>
            <ArrowRight className="sd-flow-arrow" size={18} aria-hidden="true" />
            <div className="sd-flow-node">
              <span className="sd-flow-icon">
                <ArrowDownLeft size={14} aria-hidden="true" />
              </span>
              <span>
                <small>Destino</small>
                {data.destination ? (
                  <code className="sd-mono">
                    {shortenAddress(data.destination, 6)}
                  </code>
                ) : (
                  "—"
                )}
              </span>
            </div>
          </div>

          <div className="sd-amount-hero" aria-label="Valor transferido">
            <strong className="sd-balance-value">
              {data.amountSol === null
                ? "—"
                : `${data.amountSol.toLocaleString("pt-BR", {
                    maximumFractionDigits: 6,
                  })} SOL`}
            </strong>
            <span className="sd-muted">
              Taxa de rede:{" "}
              {data.feeSol === null
                ? "—"
                : `${data.feeSol.toLocaleString("pt-BR", {
                    maximumFractionDigits: 9,
                  })} SOL`}
            </span>
          </div>

          <DropoverSection title="Informações da transação">
            <div className="sd-info-list">
              <InfoRow
                label="Status"
                value={
                  <Badge tone={data.status === "success" ? "green" : "red"} dot>
                    {data.status === "success" ? "Confirmada" : "Falha"}
                  </Badge>
                }
              />
              <InfoRow label="Bloco" value={`#${data.slot.toLocaleString("pt-BR")}`} />
              <InfoRow label="Data/Hora" value={relativeOrDate(data.blockTime)} />
              <InfoRow
                label="Taxa"
                value={
                  data.feeSol === null
                    ? "—"
                    : `${data.feeSol.toLocaleString("pt-BR", {
                        maximumFractionDigits: 9,
                      })} SOL`
                }
              />
              <InfoRow
                label="Programa"
                value={data.programLabel ?? "—"}
              />
            </div>
          </DropoverSection>

        </>
      ))}
    </div>
  );
}
