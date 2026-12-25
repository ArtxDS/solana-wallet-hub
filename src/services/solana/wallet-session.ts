import "server-only";
import { WALLET_AUTH_NONCE_TTL_SECONDS } from "@/lib/solana/wallet-auth";
import { readCookie } from "@/utils/cookies";
import {
  createWalletSession,
  getWalletSession,
  type WalletSession,
} from "./wallet-auth-nonces";

const WALLET_SESSION_COOKIE = "swa_session";
const WALLET_SESSION_MAX_AGE_SECONDS = 60 * 60;

export type ExpectedWallet = {
  address?: string | null;
  network?: string | null;
};

export function matchesWallet(
  wallet: WalletSession,
  { address, network }: ExpectedWallet,
): boolean {
  return (
    (!address || wallet.address === address) &&
    (!network || wallet.network === network)
  );
}

// The user may have switched wallet or network since signing. That session no
// longer applies, so it is ignored instead of failing the request.
export async function findWalletSession(
  request: Request,
  expected: ExpectedWallet,
): Promise<WalletSession | null> {
  const sessionId = readCookie(request, WALLET_SESSION_COOKIE);
  const session = sessionId ? await getWalletSession(sessionId) : null;
  return session && matchesWallet(session, expected) ? session : null;
}

export function openWalletSession(wallet: WalletSession): Promise<string | null> {
  return createWalletSession(
    wallet.address,
    wallet.network,
    WALLET_AUTH_NONCE_TTL_SECONDS,
  );
}

export function setWalletSessionCookie(
  response: Response,
  sessionId: string,
): void {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  response.headers.set(
    "Set-Cookie",
    `${WALLET_SESSION_COOKIE}=${sessionId}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${WALLET_SESSION_MAX_AGE_SECONDS}${secure}`,
  );
}
