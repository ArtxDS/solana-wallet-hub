"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { BASE_FEE_LAMPORTS } from "@/lib/solana/fees";
import {
  formatLamportsToSol,
  formatSolAmount,
  parseSolAmount,
} from "@/lib/solana/format";
import {
  maxTransferSol,
  solToLamports,
  TRANSFER_ISSUE_MESSAGES,
  validateSolTransfer,
  type SolTransferIssue,
} from "@/lib/solana/validation";
import { Loader2, TriangleAlert } from "lucide-react";
import { useState, type FormEvent } from "react";

export type SolTransferDraft = { to: string; amountSol: number };

type SendSolFormProps = {
  fromAddress: string;
  balance: number | null;
  networkLabel: string;
  isMainnet: boolean;
  isSending: boolean;
  onConfirm: (draft: SolTransferDraft) => void;
};

const SOL_DECIMALS = 9;

function ReviewRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-6 py-2.5 text-sm">
      <dt className="shrink-0 text-muted">{label}</dt>
      <dd className="min-w-0 break-all text-right font-medium text-strong">
        {value}
      </dd>
    </div>
  );
}

export function SendSolForm({
  fromAddress,
  balance,
  networkLabel,
  isMainnet,
  isSending,
  onConfirm,
}: SendSolFormProps) {
  const [to, setTo] = useState("");
  const [amount, setAmount] = useState("");
  const [issue, setIssue] = useState<SolTransferIssue | null>(null);
  const [draft, setDraft] = useState<SolTransferDraft | null>(null);

  const addressIssue = issue === "invalid_address" || issue === "same_address";
  const issueMessage = issue ? TRANSFER_ISSUE_MESSAGES[issue] : undefined;

  const handleReview = (event: FormEvent) => {
    event.preventDefault();
    const next = { to: to.trim(), amountSol: parseSolAmount(amount) ?? 0 };
    const nextIssue = validateSolTransfer({
      ...next,
      fromAddress,
      balanceSol: balance,
    });

    setIssue(nextIssue);
    if (!nextIssue) setDraft(next);
  };

  if (draft) {
    const totalLamports = solToLamports(draft.amountSol) + BASE_FEE_LAMPORTS;

    return (
      <div className="flex flex-col gap-5">
        <dl className="divide-y divide-line-soft">
          <ReviewRow label="Para" value={draft.to} />
          <ReviewRow
            label="Valor"
            value={`${formatSolAmount(draft.amountSol, SOL_DECIMALS)} SOL`}
          />
          <ReviewRow
            label="Taxa estimada"
            value={`${formatLamportsToSol(BASE_FEE_LAMPORTS, SOL_DECIMALS)} SOL`}
          />
          <ReviewRow
            label="Total"
            value={`${formatLamportsToSol(totalLamports, SOL_DECIMALS)} SOL`}
          />
          <ReviewRow label="Rede" value={networkLabel} />
        </dl>

        <p className="flex items-start gap-2 text-xs leading-5 text-warning">
          <TriangleAlert size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
          {isMainnet
            ? "Este envio usa SOL real e não pode ser desfeito. Confira o endereço."
            : "O envio não pode ser desfeito. Confira o endereço."}
        </p>

        <div className="grid grid-cols-2 gap-3">
          <Button
            variant="secondary"
            onClick={() => setDraft(null)}
            disabled={isSending}
          >
            Voltar
          </Button>
          <Button onClick={() => onConfirm(draft)} disabled={isSending}>
            {isSending ? (
              <>
                <Loader2 size={16} className="animate-spin" aria-hidden="true" />
                Enviando...
              </>
            ) : (
              "Confirmar envio"
            )}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form className="flex flex-col gap-5" onSubmit={handleReview} noValidate>
      <Input
        autoFocus
        label="Endereço de destino"
        name="send-sol-to"
        value={to}
        onChange={(event) => {
          setTo(event.target.value);
          setIssue(null);
        }}
        placeholder="Cole um endereço Solana"
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
        error={addressIssue ? issueMessage : undefined}
      />
      <Input
        label="Valor em SOL"
        name="send-sol-amount"
        value={amount}
        onChange={(event) => {
          setAmount(event.target.value);
          setIssue(null);
        }}
        placeholder="0,00"
        inputMode="decimal"
        autoComplete="off"
        error={issue && !addressIssue ? issueMessage : undefined}
        hint={
          balance === null
            ? undefined
            : `Disponível: ${formatSolAmount(balance, SOL_DECIMALS)} SOL`
        }
        suffix={
          balance === null ? undefined : (
            <button
              type="button"
              onClick={() => {
                setAmount(
                  maxTransferSol(balance).toLocaleString("pt-BR", {
                    maximumFractionDigits: SOL_DECIMALS,
                    useGrouping: false,
                  }),
                );
                setIssue(null);
              }}
              className="rounded-md px-1.5 py-1 text-[11px] font-bold tracking-[0.08em] text-secondary transition-colors hover:bg-primary/10 hover:text-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              MÁX
            </button>
          )
        }
      />
      <Button
        type="submit"
        className="min-h-12 w-full"
        disabled={!to.trim() || !amount.trim()}
      >
        Revisar envio
      </Button>
    </form>
  );
}
