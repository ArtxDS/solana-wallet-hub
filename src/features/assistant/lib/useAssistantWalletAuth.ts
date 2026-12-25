"use client";

import { isSolanaNetwork } from "@/lib/solana/config";
import {
  buildWalletAuthMessage,
  createWalletAuthNonce,
  WALLET_AUTH_MAX_AGE_MS,
  type WalletAuthNetwork,
  type WalletAuthPayload,
} from "@/lib/solana/wallet-auth";
import { useToast } from "@artxds/widget-kit";
import { useWallet } from "@solana/wallet-adapter-react";
import bs58 from "bs58";
import { useCallback, useMemo, useState } from "react";

const AUTH_STORAGE_PREFIX = "solana-wallet-hub:wallet-auth";

const authCache = new Map<string, WalletAuthPayload>();
const authRequests = new Map<string, Promise<WalletAuthPayload | null>>();

function isFresh(auth: WalletAuthPayload): boolean {
  return Date.now() - auth.issuedAt < WALLET_AUTH_MAX_AGE_MS - 60_000;
}

function storageKey(address: string, network: string): string {
  return `${AUTH_STORAGE_PREFIX}:${address}:${network}`;
}

function readStoredAuth(key: string): WalletAuthPayload | null {
  if (typeof window === "undefined") return null;

  try {
    const raw = window.sessionStorage.getItem(key);
    if (!raw) return null;

    const parsed = JSON.parse(raw) as WalletAuthPayload;
    if (
      typeof parsed?.address !== "string" ||
      typeof parsed?.signature !== "string" ||
      typeof parsed?.nonce !== "string"
    ) {
      return null;
    }

    return parsed;
  } catch {
    return null;
  }
}

function writeStoredAuth(key: string, payload: WalletAuthPayload): void {
  if (typeof window === "undefined") return;

  try {
    window.sessionStorage.setItem(key, JSON.stringify(payload));
  } catch {
  }
}

function getAuthNetwork(network: string): WalletAuthNetwork | null {
  if (!isSolanaNetwork(network)) return null;
  if (network === "mainnet-beta") return "mainnet-beta";
  return "devnet";
}

function getCachedAuth(key: string): WalletAuthPayload | null {
  const cached = authCache.get(key);
  if (cached) return cached;

  const stored = readStoredAuth(key);
  if (stored) authCache.set(key, stored);

  return stored;
}

export type AssistantWalletAuthState = {
  auth: WalletAuthPayload | null;
  isSigning: boolean;
  signNow: (options?: { force?: boolean }) => Promise<WalletAuthPayload | null>;
};

export function useAssistantWalletAuth(
  address: string | null | undefined,
  network: string,
): AssistantWalletAuthState {
  const { signMessage } = useWallet();
  const { showToast } = useToast();
  const [auth, setAuth] = useState<WalletAuthPayload | null>(null);
  const [isSigning, setIsSigning] = useState(false);
  const authNetwork = getAuthNetwork(network);
  const cacheKey = address && authNetwork ? storageKey(address, authNetwork) : null;
  const cached = cacheKey ? getCachedAuth(cacheKey) : null;
  const cachedAuth = cached && isFresh(cached) ? cached : null;

  const signNow = useCallback(async (
    options?: { force?: boolean },
  ): Promise<WalletAuthPayload | null> => {
    if (!address || !authNetwork || !signMessage) return null;

    const key = storageKey(address, authNetwork);
    if (!options?.force) {
      const existing = getCachedAuth(key);
      if (existing && isFresh(existing)) {
        setAuth(existing);
        return existing;
      }
    }

    let request = authRequests.get(key);
    if (!request) {
      const issuedAt = Date.now();
      const nonce = createWalletAuthNonce();
      const message = buildWalletAuthMessage(address, authNetwork, issuedAt, nonce);
      request = signMessage(new TextEncoder().encode(message))
        .then((signature) => {
          const payload: WalletAuthPayload = {
            address,
            network: authNetwork,
            message,
            signature: bs58.encode(signature),
            issuedAt,
            nonce,
          };
          authCache.set(key, payload);
          writeStoredAuth(key, payload);
          return payload;
        })
        .catch(() => {
          showToast({
            variant: "error",
            title: "Autorização da carteira",
            description: "Não foi possível assinar a autorização. Conecte a carteira e tente novamente.",
          });
          return null;
        })
        .finally(() => {
          authRequests.delete(key);
        });
      authRequests.set(key, request);
    }

    setIsSigning(true);
    try {
      const payload = await request;
      if (payload) setAuth(payload);
      return payload;
    } finally {
      setIsSigning(false);
    }
  }, [address, authNetwork, signMessage, showToast]);

  const effectiveAuth =
    auth && auth.address === address && auth.network === authNetwork && isFresh(auth)
      ? auth
      : cachedAuth;

  return useMemo(
    () => ({ auth: effectiveAuth, isSigning, signNow }),
    [effectiveAuth, isSigning, signNow],
  );
}
