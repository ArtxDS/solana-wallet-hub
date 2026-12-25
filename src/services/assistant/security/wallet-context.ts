import "server-only";
import { PublicKey } from "@solana/web3.js";
import type { AssistantContext } from "../schemas";
import { verifyWalletAuth } from "@/services/solana/wallet-auth";
import {
  findWalletSession,
  openWalletSession,
} from "@/services/solana/wallet-session";

export class WalletContextError extends Error {
  constructor(
    message: string,
    public readonly status: 400 | 401 = 400,
  ) {
    super(message);
    this.name = "WalletContextError";
  }
}

function normalizeAddress(value: string | null | undefined): string | null {
  const address = value?.trim() || null;
  if (!address) return null;

  try {
    return new PublicKey(address).toBase58();
  } catch {
    throw new WalletContextError("Endereço da carteira inválido.");
  }
}

export async function normalizeAssistantContext(
  input: AssistantContext = {},
  request?: Request,
): Promise<AssistantContext> {
  const address = normalizeAddress(input.address);
  const network = input.network ?? "devnet";
  const isMainnet = network === "mainnet-beta";

  if (typeof input.isMainnet === "boolean" && input.isMainnet !== isMainnet) {
    throw new WalletContextError("Contexto de rede inconsistente.");
  }

  const requestedNetwork =
    input.network ?? (typeof input.isMainnet === "boolean" ? network : null);

  const session = request
    ? await findWalletSession(request, { address, network: requestedNetwork })
    : null;
  const verified =
    !session && input.walletAuth
      ? await verifyWalletAuth(input.walletAuth)
      : null;

  if (verified && address && verified.address !== address) {
    throw new WalletContextError("Autorização da carteira não corresponde ao endereço.", 401);
  }
  if (verified && requestedNetwork && verified.network !== requestedNetwork) {
    throw new WalletContextError("Autorização da carteira não corresponde à rede.", 401);
  }

  const auth = session ?? verified;

  // Built field by field so the client can never supply the authenticated identity.
  const normalized: AssistantContext = {
    address: auth?.address ?? address,
    network: auth?.network ?? network,
    isMainnet: auth ? auth.network === "mainnet-beta" : isMainnet,
    mode: input.mode,
  };

  if (auth) {
    normalized.authenticatedAddress = auth.address;
    normalized.authenticatedNetwork = auth.network;
  }

  if (verified) {
    const createdSessionId = await openWalletSession(verified);
    if (createdSessionId) normalized.walletSessionId = createdSessionId;
  }

  return normalized;
}
