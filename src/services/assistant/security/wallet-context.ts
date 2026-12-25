import "server-only";
import { PublicKey } from "@solana/web3.js";
import type { AssistantContext } from "../schemas";
import { verifyWalletAuth } from "./wallet-auth";
import {
  createWalletSession,
  getWalletSession,
} from "@/services/solana/wallet-auth-nonces";
import { WALLET_AUTH_NONCE_TTL_SECONDS } from "@/lib/solana/wallet-auth";
import { readCookie } from "@/utils/cookies";

const WALLET_SESSION_COOKIE = "swa_session";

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

  const sessionId = request ? readCookie(request, WALLET_SESSION_COOKIE) : null;
  const session = sessionId ? await getWalletSession(sessionId) : null;

  let auth = session
    ? { address: session.address, network: session.network }
    : null;

  if (!auth && input.walletAuth) {
    auth = await verifyWalletAuth(input.walletAuth);
  } else if (auth && input.walletAuth) {
    const walletAuthAddress = input.walletAuth.address?.trim();
    const walletAuthNetwork = input.walletAuth.network;
    if (
      walletAuthAddress &&
      walletAuthNetwork &&
      (walletAuthAddress !== auth.address || walletAuthNetwork !== auth.network)
    ) {
      auth = await verifyWalletAuth(input.walletAuth);
    }
  }

  if (auth && address && auth.address !== address) {
    throw new WalletContextError("Autorização da carteira não corresponde ao endereço.", 401);
  }
  if (auth && input.network && auth.network !== input.network) {
    throw new WalletContextError("Autorização da carteira não corresponde à rede.", 401);
  }
  if (auth && typeof input.isMainnet === "boolean" && input.isMainnet !== (auth.network === "mainnet-beta")) {
    throw new WalletContextError("Autorização da carteira não corresponde à rede.", 401);
  }

  const normalized: AssistantContext = {
    ...input,
    address: auth?.address ?? address,
    network: auth?.network ?? network,
    isMainnet: auth ? auth.network === "mainnet-beta" : isMainnet,
  };
  delete normalized.walletAuth;

  if (auth) {
    normalized.authenticatedAddress = auth.address;
    normalized.authenticatedNetwork = auth.network;
  }

  if (!session && auth && input.walletAuth) {
    const createdSessionId = await createWalletSession(
      auth.address,
      auth.network,
      WALLET_AUTH_NONCE_TTL_SECONDS,
    );
    if (createdSessionId) normalized.walletSessionId = createdSessionId;
  }

  return normalized;
}