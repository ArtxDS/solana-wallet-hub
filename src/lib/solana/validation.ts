import { LAMPORTS_PER_SOL, PublicKey } from "@solana/web3.js";
import { BASE_FEE_LAMPORTS } from "./fees";

export function isValidSolanaAddress(address: string): boolean {
  try {
    new PublicKey(address);
    return true;
  } catch {
    return false;
  }
}

export function isDifferentAddress(
  sourceAddress: string,
  destinationAddress: string,
): boolean {
  return sourceAddress !== destinationAddress;
}

export type SolTransferIssue =
  | "invalid_address"
  | "same_address"
  | "invalid_amount"
  | "insufficient_balance";

export const TRANSFER_ISSUE_MESSAGES: Record<SolTransferIssue, string> = {
  invalid_address: "Endereço de destino inválido.",
  same_address: "O destino deve ser diferente da origem.",
  invalid_amount: "Valor de transferência inválido.",
  insufficient_balance: "Saldo insuficiente para o valor e a taxa.",
};

export function solToLamports(amountSol: number): number {
  return Math.round(amountSol * LAMPORTS_PER_SOL);
}

export function maxTransferSol(balanceSol: number): number {
  return (
    Math.max(solToLamports(balanceSol) - BASE_FEE_LAMPORTS, 0) /
    LAMPORTS_PER_SOL
  );
}

export function validateSolTransfer({
  to,
  amountSol,
  fromAddress,
  balanceSol = null,
}: {
  to: string;
  amountSol: number;
  fromAddress: string;
  balanceSol?: number | null;
}): SolTransferIssue | null {
  const destination = to.trim();

  if (!isValidSolanaAddress(destination)) return "invalid_address";
  if (!isDifferentAddress(fromAddress, destination)) return "same_address";
  if (!Number.isFinite(amountSol) || solToLamports(amountSol) <= 0) {
    return "invalid_amount";
  }
  if (balanceSol !== null && amountSol > maxTransferSol(balanceSol)) {
    return "insufficient_balance";
  }

  return null;
}
