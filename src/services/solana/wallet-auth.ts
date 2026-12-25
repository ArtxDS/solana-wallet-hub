import { ed25519 } from "@noble/curves/ed25519";
import bs58 from "bs58";
import { PublicKey } from "@solana/web3.js";
import {
  WALLET_AUTH_FUTURE_TOLERANCE_MS,
  WALLET_AUTH_MAX_AGE_MS,
  WALLET_AUTH_NONCE_TTL_SECONDS,
  buildWalletAuthMessage,
} from "@/lib/solana/wallet-auth";
import { WalletAuthPayloadSchema } from "@/lib/solana/wallet-auth-schema";
import { consumeWalletAuthNonce, type WalletSession } from "./wallet-auth-nonces";

export async function verifyWalletAuth(
  value: unknown,
  now = Date.now(),
): Promise<WalletSession | null> {
  const parsed = WalletAuthPayloadSchema.safeParse(value);
  if (!parsed.success) return null;
  const auth = parsed.data;

  const minIssuedAt = now - WALLET_AUTH_MAX_AGE_MS;
  const maxIssuedAt = now + WALLET_AUTH_FUTURE_TOLERANCE_MS;
  if (auth.issuedAt < minIssuedAt || auth.issuedAt > maxIssuedAt) return null;

  const expectedMessage = buildWalletAuthMessage(
    auth.address,
    auth.network,
    auth.issuedAt,
    auth.nonce,
  );
  if (auth.message !== expectedMessage) return null;

  try {
    const publicKey = new PublicKey(auth.address);
    const signature = bs58.decode(auth.signature);
    if (signature.length !== 64) return null;
    const message = new TextEncoder().encode(auth.message);
    if (!ed25519.verify(signature, message, publicKey.toBytes())) return null;

    const consumed = await consumeWalletAuthNonce(
      publicKey.toBase58(),
      auth.network,
      auth.nonce,
      WALLET_AUTH_NONCE_TTL_SECONDS,
    );
    if (!consumed) return null;

    return { address: publicKey.toBase58(), network: auth.network };
  } catch {
    return null;
  }
}
