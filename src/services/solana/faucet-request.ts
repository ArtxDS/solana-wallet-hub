import "server-only";
import { PublicKey } from "@solana/web3.js";

export const INVALID_FAUCET_ADDRESS_MESSAGE = "Informe um endereço Solana válido.";

export function parseFaucetRecipient(value: unknown): PublicKey | null {
  if (typeof value !== "string" || !value.trim()) return null;

  try {
    return new PublicKey(value.trim());
  } catch {
    return null;
  }
}

export function parseFaucetRequestBody(body: unknown): PublicKey | null {
  const address =
    typeof body === "object" && body !== null
      ? (body as { address?: unknown }).address
      : undefined;

  return parseFaucetRecipient(address);
}
