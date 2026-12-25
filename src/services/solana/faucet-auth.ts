import "server-only";
import type { PublicKey } from "@solana/web3.js";
import { verifyWalletAuth } from "./wallet-auth";
import {
  findWalletSession,
  matchesWallet,
  openWalletSession,
} from "./wallet-session";

export type FaucetAuthorization = {
  authorized: boolean;
  sessionId: string | null;
};

export async function authorizeFaucetRequest(
  request: Request,
  recipient: PublicKey,
  body: unknown,
): Promise<FaucetAuthorization> {
  const expected = { address: recipient.toBase58(), network: "devnet" };
  if (await findWalletSession(request, expected)) {
    return { authorized: true, sessionId: null };
  }

  const { walletAuth } = body as { walletAuth?: unknown };
  const wallet = walletAuth ? await verifyWalletAuth(walletAuth) : null;
  if (!wallet || !matchesWallet(wallet, expected)) {
    return { authorized: false, sessionId: null };
  }

  return { authorized: true, sessionId: await openWalletSession(wallet) };
}
