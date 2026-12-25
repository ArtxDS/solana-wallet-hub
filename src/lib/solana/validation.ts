import { PublicKey } from "@solana/web3.js";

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
  | "invalid_amount";

export function validateSolTransfer({
  to,
  amountSol,
  fromAddress,
}: {
  to: string;
  amountSol: number;
  fromAddress: string;
}): SolTransferIssue | null {
  const destination = to.trim();

  if (!isValidSolanaAddress(destination)) return "invalid_address";
  if (!isDifferentAddress(fromAddress, destination)) return "same_address";
  if (!Number.isFinite(amountSol) || amountSol <= 0) return "invalid_amount";

  return null;
}
