"use client";

import { useSolanaNetwork } from "@/providers/SolanaProvider";
import { ArrowLeft, SearchX } from "lucide-react";
import type { DropoverVariantProps } from "../types";

export function NotFoundVariant({ query, onBack }: DropoverVariantProps) {
  const { networkLabel } = useSolanaNetwork();

  return (
    <div className="sd-variant">
      <div className="sd-empty-state">
        <span className="sd-empty-state-icon" aria-hidden="true">
          <SearchX size={24} />
        </span>
        <span className="sd-kicker">Nenhum resultado</span>
        <h2 className="sd-title">Não foi possível identificar a consulta</h2>
        <p className="sd-muted">
          {query
            ? `Não encontramos uma carteira, transação, programa ou NFT para “${query}” na rede ${networkLabel}.`
            : "Cole um endereço ou assinatura Base58 válida para começar."}
        </p>
        <div className="sd-empty-actions">
          <button type="button" onClick={onBack} className="sd-primary-button">
            <ArrowLeft size={14} aria-hidden="true" />
            Visão Geral
          </button>
        </div>
      </div>

      <div className="sd-overview-hints" aria-label="Formatos aceitos">
        <span>32–44 caracteres: carteira ou programa</span>
        <span>86–90 caracteres: assinatura</span>
        <span>Nome ou mint: NFT / token</span>
      </div>
    </div>
  );
}
