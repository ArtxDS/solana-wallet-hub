"use client";

import type { WalletAuthPayload } from "@/lib/solana/wallet-auth";
import { createContext, useContext } from "react";
import type { AssistantMode } from "./lib/types";

export type AssistantWalletAuthContextValue = {
  auth: WalletAuthPayload | null;
  signNow: (options?: { force?: boolean }) => Promise<WalletAuthPayload | null>;
  address: string | null | undefined;
  network: string;
  mode: NonNullable<AssistantMode>;
  isMainnet: boolean;
};

const AssistantWalletAuthContext =
  createContext<AssistantWalletAuthContextValue | null>(null);

export function AssistantWalletAuthProvider({
  value,
  children,
}: {
  value: AssistantWalletAuthContextValue;
  children: React.ReactNode;
}) {
  return (
    <AssistantWalletAuthContext.Provider value={value}>
      {children}
    </AssistantWalletAuthContext.Provider>
  );
}

export function useAssistantWalletAuthContext(): AssistantWalletAuthContextValue {
  const value = useContext(AssistantWalletAuthContext);
  if (!value) {
    throw new Error(
      "useAssistantWalletAuthContext must be used within AssistantWalletAuthProvider.",
    );
  }
  return value;
}
