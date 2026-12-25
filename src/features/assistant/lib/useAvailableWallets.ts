"use client";

import { WalletReadyState, type WalletName } from "@solana/wallet-adapter-base";
import { useWallet } from "@solana/wallet-adapter-react";
import { useMemo } from "react";

const PRIORITY_WALLET_NAMES = [
  "phantom",
  "solflare",
  "backpack",
  "okx wallet",
  "okx",
];

export type AssistantWalletOption = {
  name: WalletName;
  icon: string;
};

export function useAvailableWallets() {
  const { wallets, select } = useWallet();

  const availableWallets = useMemo(
    () =>
      wallets
        .filter(
          ({ readyState }) =>
            readyState === WalletReadyState.Installed ||
            readyState === WalletReadyState.Loadable,
        )
        .sort((a, b) => {
          const aPriority = PRIORITY_WALLET_NAMES.indexOf(
            a.adapter.name.toLowerCase(),
          );
          const bPriority = PRIORITY_WALLET_NAMES.indexOf(
            b.adapter.name.toLowerCase(),
          );
          return (
            (aPriority < 0 ? Infinity : aPriority) -
            (bPriority < 0 ? Infinity : bPriority)
          );
        })
        .map(({ adapter }) => ({
          name: adapter.name,
          icon: adapter.icon,
        })),
    [wallets],
  );

  return { availableWallets, select };
}
